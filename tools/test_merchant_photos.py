import importlib.util, pathlib, unittest, tempfile, json, io, urllib.error
from unittest.mock import patch
from PIL import Image
spec=importlib.util.spec_from_file_location("repair",pathlib.Path(__file__).with_name("repair-merchant-photos.py"))
r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
HOST="https://hhcnewapp.blr1.cdn.digitaloceanspaces.com/"
class Response(io.BytesIO):
 status=200
 class Headers:
  def get_content_type(self):return "image/png"
 headers=Headers()
class PhotoTests(unittest.TestCase):
 def test_video_first(self):
  self.assertEqual(r.media({"image":[HOST+"v.mp4",HOST+"a.webp",HOST+"a.webp",HOST+"b.jpg?size=large"]},""),[HOST+"a.webp",HOST+"b.jpg?size=large"])
 def test_not_image(self):
  for u in [HOST+"x.mp4?image.jpg",HOST+"x.avif","http://sastamilaga.com/a.png","https://evil.invalid/a.jpg"]:
   self.assertFalse(r.photo(u))
 def test_static_gif_url(self):
  self.assertTrue(r.photo(HOST+"photo.gif"))
 def test_numeric_taxonomy(self):
  self.assertEqual(r.category({"category":"Fashion & Apparel"},"166",{"Apparel & Accessories":"166"},{},"a"),"Apparel & Accessories")
 def test_exact_identity(self):
  raw='<script type="application/ld+json">'+json.dumps({"@type":"Product","sku":"a","image":[HOST+"a.jpg"]})+'</script>'
  self.assertEqual(r.page_product(raw,"a")["sku"],"a")
  with self.assertRaises(ValueError):r.page_product(raw,"b")
 def test_taxonomy(self):
  self.assertEqual(r.category({"category":"Fashion & Apparel"},"",{"Apparel & Accessories"},{},"a"),"Apparel & Accessories")
  self.assertIsNone(r.category({"category":"Uncategorized"},"",{"Apparel & Accessories"},{},"a"))
 def test_dimensions_decoded(self):
  for size,expected in [((499,700),False),((500,500),True),((800,499),False)]:
   buf=io.BytesIO();Image.new("RGB",size).save(buf,format="PNG")
   with patch.object(r.urllib.request,"build_opener") as opener:
    opener.return_value.open.return_value=Response(buf.getvalue())
    self.assertEqual(r.probe(HOST+"a.png")["ok"],expected)
 def test_fake_photo_and_404(self):
  with patch.object(r.urllib.request,"build_opener") as opener:
   opener.return_value.open.return_value=Response(b"not an image")
   self.assertFalse(r.probe(HOST+"a.png")["ok"])
   opener.return_value.open.side_effect=urllib.error.HTTPError(HOST+"a.png",404,"not found",{},None)
   self.assertFalse(r.probe(HOST+"a.png")["ok"])
if __name__=="__main__": unittest.main()
