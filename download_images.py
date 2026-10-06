import urllib.request
import urllib.parse
import json
import re
import os
import subprocess

images = {
    "hecta-img-2.webp": "woman relaxing at home modern african",
    "hecta-img-15.webp": "business deal handshake office african",
    "hecta-img-8.webp": "modern residential street houses",
    "hecta-img-9.webp": "residential neighbourhood houses sunset",
    "hecta-img-7.webp": "happy woman receiving keys home",
    "hecta-img-1.webp": "signing contract tablet hands",
    "hecta-img-3.webp": "happy couple new home african",
    "hecta-img-6.webp": "street houses golden hour architecture",
    "hecta-img-13.webp": "modern apartment interior bright",
    "hecta-img-4.webp": "cozy living room interior",
    "hecta-img-14.webp": "family at home happy african"
}

def get_unsplash_image(query):
    try:
        url = "https://unsplash.com/s/photos/" + urllib.parse.quote(query)
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        html = urllib.request.urlopen(req).read().decode('utf-8')
        
        # Unsplash puts data in a next.js script tag
        match = re.search(r'https://images.unsplash.com/photo-[a-zA-Z0-9\-]+', html)
        if match:
            # We add query params to get a good size and format
            base_url = match.group(0)
            return base_url + "?w=1200&q=80&fm=webp"
    except Exception as e:
        print(f"Error fetching {query}: {e}")
    return None

os.makedirs("public/images", exist_ok=True)

for filename, query in images.items():
    print(f"Searching for: {query}...")
    img_url = get_unsplash_image(query)
    if img_url:
        print(f"Downloading {img_url} to public/images/{filename}...")
        req = urllib.request.Request(img_url, headers={'User-Agent': 'Mozilla/5.0'})
        with open(f"public/images/{filename}", "wb") as f:
            f.write(urllib.request.urlopen(req).read())
    else:
        print(f"Could not find image for {query}")

print("Done!")
