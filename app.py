import time
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for parsed feed entries
feed_cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 900  # Cache feed for 15 minutes by default

def fetch_and_parse_feed(force_refresh=False):
    """
    Fetches the Atom feed from Google Cloud feeds and splits daily notes
    into individual sub-updates by `<h3>` tags.
    """
    now = time.time()
    if not force_refresh and feed_cache["data"] and (now - feed_cache["last_fetched"] < CACHE_DURATION):
        return feed_cache["data"]
        
    try:
        # Fetch raw XML feed content
        response = requests.get(FEED_URL, timeout=15)
        if response.status_code != 200:
            return {"error": f"Failed to fetch feed. Status code: {response.status_code}"}
            
        # Parse XML
        root = ET.fromstring(response.content)
        
        # Atom feed namespace extraction
        namespace = ""
        if root.tag.startswith("{"):
            namespace = root.tag.split("}")[0] + "}"
            
        feed_title_elem = root.find(f"{namespace}title")
        feed_title = feed_title_elem.text if feed_title_elem is not None else "BigQuery Release Notes"
        
        entries = root.findall(f"{namespace}entry")
        parsed_entries = []
        
        for entry in entries:
            title_elem = entry.find(f"{namespace}title")
            updated_elem = entry.find(f"{namespace}updated")
            id_elem = entry.find(f"{namespace}id")
            
            entry_title = title_elem.text if title_elem is not None else "Unknown Date"
            entry_updated = updated_elem.text if updated_elem is not None else ""
            entry_id = id_elem.text if id_elem is not None else ""
            
            # Find entry link
            entry_link_elem = entry.find(f"{namespace}link")
            entry_link = ""
            if entry_link_elem is not None:
                entry_link = entry_link_elem.attrib.get("href", "")
            if not entry_link:
                entry_link = "https://cloud.google.com/bigquery/docs/release-notes"
                
            content_elem = entry.find(f"{namespace}content")
            html_content = content_elem.text if content_elem is not None else ""
            
            # Parse updates inside this entry using BeautifulSoup
            soup = BeautifulSoup(html_content, "html.parser")
            updates = []
            
            current_type = "Update"
            current_elements = []
            
            for child in soup.contents:
                if child.name == "h3":
                    # Save previous sub-update if any elements were accumulated
                    sub_html = "".join(str(el) for el in current_elements).strip()
                    sub_text = BeautifulSoup(sub_html, "html.parser").get_text().strip()
                    if sub_text or sub_html:
                        updates.append({
                            "type": current_type,
                            "html": sub_html,
                            "text": sub_text
                        })
                    current_type = child.get_text().strip()
                    current_elements = []
                else:
                    if str(child).strip():
                        current_elements.append(child)
                        
            # Save the final accumulated sub-update
            sub_html = "".join(str(el) for el in current_elements).strip()
            sub_text = BeautifulSoup(sub_html, "html.parser").get_text().strip()
            if sub_text or sub_html or not updates:
                updates.append({
                    "type": current_type,
                    "html": sub_html,
                    "text": sub_text
                })
                
            # Formulate individual updates
            for idx, update in enumerate(updates):
                update["id"] = f"{entry_id}-{idx}"
                update["date"] = entry_title
                update["updated_iso"] = entry_updated
                update["link"] = entry_link
                
            parsed_entries.append({
                "date": entry_title,
                "updated_iso": entry_updated,
                "id": entry_id,
                "link": entry_link,
                "updates": updates
            })
            
        data = {
            "title": feed_title,
            "last_updated": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(now)),
            "entries": parsed_entries
        }
        
        # Cache results
        feed_cache["data"] = data
        feed_cache["last_fetched"] = now
        return data
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {"error": f"An error occurred while parsing the feed: {str(e)}"}

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/feed")
def get_feed():
    force_refresh = request.args.get("refresh", "").lower() == "true"
    result = fetch_and_parse_feed(force_refresh=force_refresh)
    
    if "error" in result:
        return jsonify(result), 500
    return jsonify(result)

if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
