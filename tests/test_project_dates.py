import sys, unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import update_project_dates as dates
class DateTest(unittest.TestCase):
    def test_public_date_not_registration_date(self):
        d={"items":{"land-scout":{"updated_at":"2026-11-15"}}}
        with patch.object(dates,"commit_date",return_value="2026-12-27T02:00:00Z"):
            dates.refresh([{"id":"land-scout"}],d)
        self.assertEqual(d["items"]["land-scout"]["updated_at"],"2026-12-27T02:00:00Z")
    def test_initial_etag_does_not_invent_update(self):
        d={"items":{"site":{"updated_at":"2026-12-20"}}}
        projects=[{"id":"site","url":"https://site.vercel.app/"}]
        with patch.object(dates,"fingerprint",return_value='"aaaaaaaaaaaaaaaa"'):
            dates.refresh(projects,d)
            dates.refresh(projects,d)
        self.assertEqual(d["items"]["site"]["updated_at"],"2026-12-20")
        with patch.object(dates,"fingerprint",return_value='"bbbbbbbbbbbbbbbb"'):
            dates.refresh(projects,d)
        self.assertNotEqual(d["items"]["site"]["updated_at"],"2026-12-20")
    def test_protected_source_is_not_retried(self):
        d={"items":{"site":{"updated_at":"2026-12-20"}}}
        projects=[{"id":"site","url":"https://site.vercel.app/"}]
        with patch.object(dates,"fingerprint",side_effect=HTTPError("https://site.vercel.app",401,"blocked",{},None)) as spy:
            dates.refresh(projects,d)
            dates.refresh(projects,d)
            self.assertEqual(spy.call_count,1)
        self.assertEqual(d["items"]["site"]["updated_at"],"2026-12-20")
        self.assertTrue(d["items"]["site"]["source_blocked"])
