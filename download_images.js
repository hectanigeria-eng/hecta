const fs = require('fs');
const https = require('https');
const path = require('path');

const images = {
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
};

fs.mkdirSync('public/images', { recursive: true });

async function fetchHtml(url) {
    return new Promise((resolve, reject) => {
        https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
            let data = '';
            if (res.statusCode === 301 || res.statusCode === 302) {
                return fetchHtml(res.headers.location).then(resolve).catch(reject);
            }
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(data));
        }).on('error', reject);
    });
}

async function downloadImage(url, filename) {
    return new Promise((resolve, reject) => {
        https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
            if (res.statusCode === 301 || res.statusCode === 302) {
                return downloadImage(res.headers.location, filename).then(resolve).catch(reject);
            }
            const file = fs.createWriteStream(path.join('public/images', filename));
            res.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', reject);
    });
}

async function main() {
    for (const [filename, query] of Object.entries(images)) {
        console.log(`Searching for: ${query}`);
        const queryUrl = `https://unsplash.com/s/photos/${encodeURIComponent(query)}`;
        try {
            const html = await fetchHtml(queryUrl);
            const match = html.match(/https:\/\/images\.unsplash\.com\/photo-[a-zA-Z0-9\-]+/);
            if (match) {
                const photoUrl = match[0] + "?w=1200&q=80&fm=webp";
                console.log(`Downloading ${photoUrl} to ${filename}...`);
                await downloadImage(photoUrl, filename);
            } else {
                console.log(`Could not find image for ${query}`);
            }
        } catch (e) {
            console.error(`Error with ${query}:`, e);
        }
    }
    console.log("Done!");
}

main();
