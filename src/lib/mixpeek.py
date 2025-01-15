import time
from typing import Dict, Any

# --- Mixpeek SDK imports (ONLY the API modules) ---
from mixpeek_client.api.namespaces import (
    create_namespace_v1_namespaces_post,
    delete_namespace_v1_namespaces_namespace_delete,
)

from mixpeek_client.api.collections import (
    create_collection_v1_collections_post,
    delete_collection_v1_collections_collection_delete,
)

from mixpeek_client.api.ingest_assets import (
    ingest_video_url_v1_ingest_videos_url_post,
    ingest_image_url_v1_ingest_images_url_post,
)

from mixpeek_client.api.tasks import (
    get_task_v1_tasks_task_id_get,
)

# For searching features/assets:
from mixpeek_client.api.feature_search import search_features_v1_features_search_post

# ---------------------------------------------------------------------------
# In-memory DB (just for demo)
# ---------------------------------------------------------------------------
MOCK_DB = {
    "namespaces": [],   # e.g. { "org_id": "ACME", "namespace_id": "ns-abc123" }
    "collections": []   # e.g. { "folder_name": "Q1-Reports", "collection_id": "col-xyz456" }
}

# ---------------------------------------------------------------------------
# Namespaces (Organization-Level)
# ---------------------------------------------------------------------------

def create_namespace_for_org(org_id: str) -> str:
    """
    Creates a namespace for the given organization using
    'create_namespace_v1_namespaces_post', returns the namespace_id.
    """
    # Instead of importing models, pass a dict or kwargs
    namespace_body = {
        "name": f"org_{org_id}_namespace",
        "description": f"Namespace for organization {org_id}"
    }

    response = create_namespace_v1_namespaces_post(**namespace_body)
    # The response should have a 'namespace_id' attribute.
    namespace_id = response.namespace_id

    # Store in mock DB
    MOCK_DB["namespaces"].append({
        "org_id": org_id,
        "namespace_id": namespace_id
    })
    return namespace_id

def delete_namespace(namespace_id: str) -> None:
    """
    Deletes a namespace by ID using 'delete_namespace_v1_namespaces_namespace_delete'.
    """
    delete_namespace_v1_namespaces_namespace_delete(namespace=namespace_id)
    # Remove from mock DB
    MOCK_DB["namespaces"] = [
        ns for ns in MOCK_DB["namespaces"] if ns["namespace_id"] != namespace_id
    ]

# ---------------------------------------------------------------------------
# Collections (Folder-Level)
# ---------------------------------------------------------------------------

def create_collection(folder_name: str, namespace_id: str) -> str:
    """
    Creates a Mixpeek collection (treated as a 'folder') inside the given namespace.
    """
    collection_body = {
        "name": folder_name,
        "namespace_id": namespace_id
    }
    response = create_collection_v1_collections_post(**collection_body)
    collection_id = response.collection_id

    MOCK_DB["collections"].append({
        "folder_name": folder_name,
        "collection_id": collection_id,
        "namespace_id": namespace_id
    })
    return collection_id

def delete_collection(collection_id: str) -> None:
    """
    Deletes a Mixpeek collection (folder).
    """
    delete_collection_v1_collections_collection_delete(collection=collection_id)
    MOCK_DB["collections"] = [
        col for col in MOCK_DB["collections"] if col["collection_id"] != collection_id
    ]

# ---------------------------------------------------------------------------
# Asset Ingestion (Video/Image/Text)
# ---------------------------------------------------------------------------

def ingest_video(namespace_id: str, collection_id: str, video_url: str) -> str:
    """
    Ingests a video by URL, returning the task_id for polling.
    """
    body = {
        "namespace_id": namespace_id,
        "collection_id": collection_id,
        "url": video_url
    }
    resp = ingest_video_url_v1_ingest_videos_url_post(**body)
    return resp.task_id

def ingest_image(namespace_id: str, collection_id: str, image_url: str) -> str:
    """
    Ingests an image by URL, returning the task_id for polling.
    """
    body = {
        "namespace_id": namespace_id,
        "collection_id": collection_id,
        "url": image_url
    }
    resp = ingest_image_url_v1_ingest_images_url_post(**body)
    return resp.task_id

def poll_task(task_id: str, interval_sec: int = 2) -> Dict[str, Any]:
    """
    Polls a Mixpeek task until it completes or fails.
    Returns the final task info.
    """
    while True:
        info = get_task_v1_tasks_task_id_get(task_id=task_id)
        status = (info.status or "").upper()
        if status in ["DONE", "FAILED", "SKIPPED", "CANCELLED"]:
            return info
        time.sleep(interval_sec)

# ---------------------------------------------------------------------------
# Searching
# ---------------------------------------------------------------------------

def search_in_namespace(namespace_id: str, query_text: str) -> list:
    """
    Searches features in the given namespace. 
    (You may also filter by collection if needed.)
    """
    body = {
        "namespace_id": namespace_id,
        "query": query_text
    }
    resp = search_features_v1_features_search_post(**body)
    # Typically returns something like:
    # { "results": [ { "feature_id": ..., "score": ..., ... }, ... ] }
    return resp.results

# ---------------------------------------------------------------------------
# Example Usage
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    org_id = "ACME-CORP"

    # 1. Create a namespace for the organization (no user_id used)
    print("Creating namespace for organization...")
    namespace_id = create_namespace_for_org(org_id)
    print(f"Namespace created: {namespace_id}")

    # 2. Create a 'folder' -> Mixpeek collection
    folder_name = "Q1-Reports"
    print("Creating a collection (folder) in that namespace...")
    collection_id = create_collection(folder_name, namespace_id)
    print(f"Collection created: {collection_id}")

    # 3. Ingest an image (example)
    image_url = "https://example.com/some-image.jpg"
    print("Ingesting an image into our new folder/collection...")
    task_id = ingest_image(namespace_id, collection_id, image_url)
    print(f"Task ID: {task_id}")

    # 4. Poll until ingestion finishes
    final_task_info = poll_task(task_id)
    print("Final task info:", final_task_info)

    # 5. Search in the namespace
    print("Searching namespace for 'report'...")
    results = search_in_namespace(namespace_id, "report")
    print("Search results:", results)

    # 6. Clean up: if you want to remove the collection when folder is deleted
    print("Deleting the collection (folder)...")
    delete_collection(collection_id)

    # 7. Optionally delete the namespace if no longer needed
    print("Deleting the namespace...")
    delete_namespace(namespace_id)

    print("All done.")
