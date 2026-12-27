"""
GitHub catalog sync for Tech Deals IL.

Required Render environment variables:
  GITHUB_TOKEN = fine-grained token with Contents: Read and write
  GITHUB_REPO  = navetalbi12-commits/tech-deals-il
Optional:
  GITHUB_BRANCH = main

This module stores regular product URLs separately from affiliate URLs.
It never invents affiliate links.
"""
import os
import json
import base64
import logging
import requests
from urllib.parse import quote

log = logging.getLogger("auto_poster")

API_ROOT = "https://api.github.com"
REPO = os.getenv("GITHUB_REPO", "").strip()
TOKEN = os.getenv("GITHUB_TOKEN", "").strip()
BRANCH = os.getenv("GITHUB_BRANCH", "main").strip() or "main"
FILE_PATH = "public/products.json"


def _headers():
    if not TOKEN:
        raise RuntimeError("GITHUB_TOKEN is missing")
    return {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {TOKEN}",
        "X-GitHub-Api-Version": "2022-11-28"
    }


def _api_url():
    if not REPO or "/" not in REPO:
        raise RuntimeError("GITHUB_REPO must be owner/repository")
    return f"{API_ROOT}/repos/{REPO}/contents/{quote(FILE_PATH, safe='/')}"


def _read_catalog():
    response = requests.get(
        _api_url(),
        headers=_headers(),
        params={"ref": BRANCH},
        timeout=20
    )
    if response.status_code == 404:
        return [], None
    response.raise_for_status()
    payload = response.json()
    raw = base64.b64decode(payload["content"]).decode("utf-8")
    data = json.loads(raw)
    if not isinstance(data, list):
        raise ValueError("public/products.json must contain a JSON array")
    return data, payload.get("sha")


def upsert_product(product):
    """
    Add or update a product by normalized product_url.
    Returns True only after GitHub confirms the commit.
    """
    try:
        url = str(product.get("url") or product.get("product_url") or "").strip()
        title = str(product.get("title") or "").strip()
        if not url.startswith(("https://", "http://")) or not title:
            log.warning("Skipping catalog sync: missing title or valid URL")
            return False

        image = str(product.get("image") or product.get("image_url") or "").strip()
        if not image.startswith(("https://", "http://")):
            image = ""

        item = {
            "title": title[:240],
            "category": str(product.get("category") or "גאדג'טים")[:50],
            "price": str(product.get("price") or "")[:40],
            "currency": "",
            "image_url": image,
            "product_url": url,
            "affiliate_url": "",
            "description": str(product.get("description") or "")[:500]
        }

        catalog, sha = _read_catalog()
        match_index = next(
            (i for i, existing in enumerate(catalog)
             if existing.get("product_url") == url),
            None
        )
        if match_index is None:
            catalog.insert(0, item)
        else:
            old = catalog[match_index]
            # Preserve a verified affiliate link previously added manually.
            item["affiliate_url"] = old.get("affiliate_url", "")
            catalog[match_index] = item

        catalog = catalog[:100]
        encoded = base64.b64encode(
            (json.dumps(catalog, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
        ).decode("ascii")

        body = {
            "message": f"Update product catalog: {title[:60]}",
            "content": encoded,
            "branch": BRANCH
        }
        if sha:
            body["sha"] = sha

        response = requests.put(
            _api_url(),
            headers=_headers(),
            json=body,
            timeout=25
        )
        response.raise_for_status()
        log.info("GitHub catalog updated: %s", title)
        return True

    except Exception as exc:
        log.error("GitHub catalog update failed: %s", exc)
        return False
