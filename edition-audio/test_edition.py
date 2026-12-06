import json
import tempfile
import unittest
from pathlib import Path
from edition import read_edition
from stage import decorate

DATE='2026-12-07'
ORDER=[4, 1, 8, 2, 5, 7, 3, 6, 9, 10]
def fixture():
    nav=''.join(f'<a href="#item-{i}">Chapter {i}</a>' for i in ORDER)
    body=''.join(f'<p><span id="item-{i}"></span></p><h2>Chapter {i}</h2><p>Summary: A.</p>'
                 f'<p>Why it matters: B.</p><p>Source: <a href="https://example.org/{i}">Publisher</a></p>'
                 f'<div data-feedback-story-id="story-{i}" data-feedback-brief-date="{DATE}"></div>' for i in ORDER)
    return f'<html><head></head><body><main><h1>December 7 Brief</h1><section class="edition-overview">{nav}</section>{body}</main></body></html>'


class EditionTests(unittest.TestCase):
    def test_order_follows_edition(self):
        _, items=read_edition(fixture(),DATE)
        self.assertEqual([x['id'] for x in items[:10]],[f'story-{i}' for i in ORDER])
        self.assertEqual([x['article'] for x in items[:6]],list(range(1,7)))

    def test_only_complete_source_is_offered(self):
        with tempfile.TemporaryDirectory() as work:
            path=Path(work)/'sources.json'
            path.write_text(json.dumps({'edition_date':DATE,'articles':{'story-4':{'url':'https://example.org/4','permission':'Test author','paragraphs':['Test.']}}}))
            _,items=read_edition(fixture(),DATE,path)
            self.assertEqual(items[0]['source']['passages'],['Test.'])
            self.assertNotIn('passages',items[1]['source'])

    def test_source_is_bound_to_exact_publisher(self):
        with tempfile.TemporaryDirectory() as work:
            path=Path(work)/'sources.json'
            path.write_text(json.dumps({'edition_date':DATE,'articles':{'story-4':{'url':'https://other.example','permission':'Test','paragraphs':['Test.']}}}))
            _,items=read_edition(fixture(),DATE,path)
            self.assertEqual(items[0]['source'],{'url':'https://example.org/4'})

    def test_rejects_stale_day(self):
        with self.assertRaises(ValueError):
            read_edition(fixture(),'2026-12-06')

    def test_requires_all_ten_editorial_items(self):
        with self.assertRaises(ValueError):
            read_edition(fixture().replace('<a href="#item-9">Chapter 9</a>',''),DATE)

    def test_basic_interface_has_no_edition_select(self):
        page=decorate(fixture(),True,'/Daily-AI-Brief-Compiler/reader-assets/test/','/test.js')
        self.assertIn('id="lab-audio"',page)
        self.assertIn('id="lab-chapters"',page)
        self.assertIn('id="lab-speed"',page)
        self.assertNotIn('Short ·',page)

    def test_only_home_scrolls(self):
        self.assertNotIn('data-reader-home',decorate(fixture(),False,'/reader/','/manifest.js'))
        self.assertIn('data-reader-home',decorate(fixture(),True,'/reader/','/manifest.js'))

    def test_decorating_twice_rejected(self):
        with self.assertRaises(ValueError):
            decorate(decorate(fixture(),True,'/reader/','/manifest.js'),True,'/reader/','/manifest.js')

if __name__=='__main__':
    unittest.main()
