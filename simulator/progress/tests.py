from django.test import TestCase
from .models import Attempt, Missed
from .views import BANK, CCES_BANK


class ProgressTests(TestCase):
    def send(self, **payload):
        return self.client.post("/api/progress/", payload, content_type="application/json")

    def test_retry_and_duplicate_submission(self):
        items = [{"id": i, "answers": []} for i in range(5)]
        items[0]["answers"] = [3]
        items[1]["answers"] = [0]
        exam = dict(action="exam", items=items, end=50, finished=40)
        self.assertEqual(self.send(**exam).status_code, 200)
        self.assertEqual(Attempt.objects.get().counts[BANK[0][0]],
                         dict(right=1, total=5, incomplete=3))
        self.assertEqual(Missed.objects.get().prompt, BANK[0][1])
        self.send(action="practice", items=[{"id": 0, "answers": [0]}])
        self.send(**exam)
        self.assertEqual(Attempt.objects.count(), 1)
        self.assertFalse(Missed.objects.exists())

    def test_atomic_validation(self):
        items = [{"id": i, "answers": [3]} for i in range(5)]
        items[-1]["answers"] = [8]
        response = self.send(action="exam", items=items, end=2, finished=1)
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Missed.objects.exists())
        self.assertFalse(Attempt.objects.exists())

    def test_import(self):
        row = dict(end=10, finished=None, counts={"VPN": dict(total=5, right=2, incomplete=1)})
        for _ in range(2):
            self.send(action="import", history=[row], missed=["Test question"])
        self.assertEqual(Attempt.objects.get().right, 2)
        self.assertEqual(Missed.objects.count(), 1)

    def test_hard_mode(self):
        items = []
        groups = set()
        for index, row in enumerate(BANK):
            study = row[5]
            if study["level"] not in ("Hard", "Expert") or study["group"] in groups:
                continue
            groups.add(study["group"])
            items.append({"id": index, "answers": list(range(row[3]))})
            if len(items) == 50:
                break
        self.assertEqual(len(items), 50)
        response = self.send(action="exam", items=items, end=50, finished=40)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Attempt.objects.get().right, 50)
        items[-1] = {"id": 0, "answers": []}
        response = self.send(action="exam", items=items, end=51, finished=41)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Attempt.objects.count(), 1)

    def test_comparison_is_separate_and_atomic(self):
        topic = "Maestro vs ElasticXL"
        items = [{"id": i, "answers": list(range(row[3]))}
                 for i, row in enumerate(BANK) if row[0] == topic]
        self.assertEqual(len(items), 50)
        response = self.send(action="exam", items=items, end=120, finished=110)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Attempt.objects.get().counts[topic]["right"], 50)
        other = next(i for i, row in enumerate(BANK)
                     if row[0] != topic and row[5]["level"] == "Hard")
        items[-1] = {"id": other, "answers": [3]}
        response = self.send(action="exam", items=items, end=130, finished=125)
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Missed.objects.exists())


class CertificationTests(TestCase):
    ccse = "/api/progress/"
    cces = "/cces/api/progress/"

    def post(self, url, payload, expected=200):
        response = self.client.post(url, payload, content_type="application/json")
        self.assertEqual(response.status_code, expected)
        return response.json()

    def test_pages_load_only_their_own_bank(self):
        for url, own, other in [("/", "questions", "cces"), ("/cces/", "cces", "questions")]:
            page = self.client.get(url)
            self.assertContains(page, f"/static/{own}.js")
            self.assertNotContains(page, f"/static/{other}.js")

    def test_same_timestamp_different_histories_and_retries(self):
        items = [dict(id=i, answers=[3]) for i in range(5)]
        payload = dict(action="exam", items=items, end=50, finished=40)
        original = self.post(self.ccse, payload)
        self.assertEqual(self.client.get(self.cces).json(), {"history": [], "missed": []})
        saved = self.post(self.cces, payload)
        self.assertEqual(len(saved["history"]), 1)
        self.assertEqual(set(saved["missed"]), {row[1] for row in CCES_BANK[:5]})
        retry = dict(action="practice", items=[dict(id=0, answers=[0])])
        corrected = self.post(self.cces, retry)
        self.assertEqual(len(corrected["missed"]), 4)
        self.assertEqual(self.post(self.cces, payload), corrected)
        self.assertEqual(self.client.get(self.ccse).json(), original)
        self.post(self.cces, dict(action="import", **original), 400)
        self.assertEqual(self.client.get(self.cces).json(), corrected)

    def test_cces_grading_and_sizes(self):
        for size in (5, 20, 40, 50, 100):
            items = [dict(id=i, answers=list(range(row[3])))
                     for i, row in enumerate(CCES_BANK[:size])]
            payload = dict(action="exam", items=items, end=size, finished=size)
            if size > 40:
                self.post(self.cces, payload, 400)
                continue
            result = self.post(self.cces, payload)
            self.assertEqual(result["history"][0]["right"], size)
        self.assertEqual(self.client.get(self.ccse).json(), {"history": [], "missed": []})

    def test_cces_all_keys(self):
        for i, row in enumerate(CCES_BANK):
            with self.subTest(question=i):
                def practice(answers):
                    return self.post(self.cces, dict(action="practice", items=[
                        dict(id=i, answers=answers)]))["missed"]
                self.assertEqual(practice([3, 2][:row[3]]), [row[1]])
                self.assertEqual(practice(list(reversed(range(row[3])))), [])
