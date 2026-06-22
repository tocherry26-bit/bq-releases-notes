import os
import time
import requests
import json
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_FILE = "feed_cache.json"
CACHE_DURATION_SECS = 3600  # 1 hour cache

def fetch_and_parse_feed(bypass_cache=False):
    # Check cache file
    if not bypass_cache and os.path.exists(CACHE_FILE):
        mtime = os.path.getmtime(CACHE_FILE)
        if time.time() - mtime < CACHE_DURATION_SECS:
            try:
                with open(CACHE_FILE, 'r') as f:
                    data = json.load(f)
                    # Mark source as cache
                    data["source"] = "cache"
                    return data
            except Exception as e:
                app.logger.error(f"Error reading cache: {e}")

    try:
        app.logger.info("Fetching fresh feed from Google Cloud docs...")
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        xml_data = response.content
        
        # Parse XML
        namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
        root = ET.fromstring(xml_data)
        
        entries = []
        for entry_node in root.findall('atom:entry', namespaces):
            title = entry_node.find('atom:title', namespaces)
            title_text = title.text.strip() if title is not None else ""
            
            entry_id = entry_node.find('atom:id', namespaces)
            entry_id_text = entry_id.text.strip() if entry_id is not None else ""
            
            updated = entry_node.find('atom:updated', namespaces)
            updated_text = updated.text.strip() if updated is not None else ""
            
            # Find alternate link
            link_elem = entry_node.find("atom:link[@rel='alternate']", namespaces)
            if link_elem is None:
                link_elem = entry_node.find("atom:link", namespaces)
            link_text = link_elem.get('href', '').strip() if link_elem is not None else ''
            
            content_elem = entry_node.find('atom:content', namespaces)
            content_html = content_elem.text if content_elem is not None else ''
            
            # Parse HTML content into multiple updates
            updates = []
            if content_html:
                soup = BeautifulSoup(content_html, 'html.parser')
                
                current_type = "General"
                current_elements = []
                
                # Walk through top level items
                for child in soup.contents:
                    if child.name == 'h3':
                        # If we already collected elements under a previous heading, save them
                        if current_elements:
                            html_str = "".join(str(e) for e in current_elements)
                            text_str = BeautifulSoup(html_str, 'html.parser').get_text(separator=" ").strip()
                            text_str = " ".join(text_str.split())
                            updates.append({
                                "type": current_type,
                                "content_html": html_str,
                                "content_text": text_str
                            })
                            current_elements = []
                        current_type = child.get_text().strip()
                    elif child.name is not None:
                        current_elements.append(child)
                    elif isinstance(child, str) and child.strip():
                        current_elements.append(child)
                        
                # Add the last block
                if current_elements or current_type != "General":
                    html_str = "".join(str(e) for e in current_elements)
                    text_str = BeautifulSoup(html_str, 'html.parser').get_text(separator=" ").strip()
                    text_str = " ".join(text_str.split())
                    updates.append({
                        "type": current_type,
                        "content_html": html_str,
                        "content_text": text_str
                    })
            else:
                updates.append({
                    "type": "General",
                    "content_html": "<p>No detailed content available.</p>",
                    "content_text": "No detailed content available."
                })
            
            entries.append({
                "date": title_text,
                "id": entry_id_text,
                "updated": updated_text,
                "link": link_text,
                "updates": updates
            })
            
        result = {
            "status": "success",
            "source": "network",
            "last_updated": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime()),
            "entries": entries
        }
        
        # Save cache
        with open(CACHE_FILE, 'w') as f:
            json.dump(result, f, indent=2)
            
        return result
    except Exception as e:
        app.logger.error(f"Error fetching/parsing feed: {e}")
        # Return cache if available as fallback
        if os.path.exists(CACHE_FILE):
            try:
                with open(CACHE_FILE, 'r') as f:
                    cached_data = json.load(f)
                    cached_data["source"] = "stale_fallback"
                    cached_data["error"] = str(e)
                    return cached_data
            except:
                pass
        return {"status": "error", "source": "none", "message": str(e), "entries": []}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def releases():
    bypass_cache = request.args.get('refresh', 'false').lower() == 'true'
    data = fetch_and_parse_feed(bypass_cache=bypass_cache)
    return jsonify(data)

if __name__ == '__main__':
    # Run application
    app.run(host='0.0.0.0', port=5000, debug=True)
