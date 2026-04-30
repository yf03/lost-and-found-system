# fyp-backend/python/image_similarity.py
import sys
import json
from PIL import Image
from transformers import CLIPProcessor, CLIPModel
from annoy import AnnoyIndex
import torch
import os

# Redirect print statements to stderr
def debug_print(*args, **kwargs):
    print(*args, file=sys.stderr, **kwargs)

# Initialize the CLIP model and processor
model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")

# Get the correct uploads folder path
script_dir = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(os.path.dirname(script_dir), 'uploads')

# Ensure the uploads directory exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Function to extract image embedding using CLIP
def extract_image_embedding(image_path):
    try:
        image = Image.open(image_path).convert('RGB')
        inputs = processor(images=image, return_tensors="pt")
        with torch.no_grad():
            embeddings = model.get_image_features(**inputs)
            embeddings = embeddings.squeeze().numpy()
            
        debug_print(f"Extracted embeddings for {image_path}")
        return embeddings
    except Exception as e:
        debug_print(f"Error processing {image_path}: {str(e)}")
        raise

# Set dimension for CLIP embeddings
dimension = 512

# Path for saving/loading the index
index_path = os.path.join(script_dir, 'image_embeddings.ann')
image_paths_file = os.path.join(script_dir, 'image_paths.json')

# Function to build or update the index
def build_or_update_index():
    annoy_index = AnnoyIndex(dimension, 'angular')
    image_paths = []
    
    # Always rebuild the index to ensure it's up to date
    
    # Loop through all images in the uploads folder
    for idx, filename in enumerate(os.listdir(UPLOAD_FOLDER)):
        if filename.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp')):
            image_path = os.path.join(UPLOAD_FOLDER, filename)
            try:
                embedding = extract_image_embedding(image_path)
                annoy_index.add_item(idx, embedding)
                # Store just the filename, not the full path
                image_paths.append(filename)
                debug_print(f"Added {filename} to index")
            except Exception as e:
                debug_print(f"Skipping {filename} due to error: {str(e)}")
                continue
    
    debug_print(f"Number of items in Annoy index: {annoy_index.get_n_items()}")
    
    # Build and save the index
    num_trees = 100
    annoy_index.build(num_trees)
    annoy_index.save(index_path)
    
    # Save image paths
    with open(image_paths_file, 'w') as f:
        json.dump(image_paths, f)
    
    return annoy_index, image_paths

# Always rebuild the index to ensure it's up to date with the latest uploads
debug_print("Building new Annoy index with latest uploads.")
annoy_index, image_paths = build_or_update_index()

# Function to find similar images
def find_similar_images(image_path, num_matches=5):
    try:
        # Check if file exists first
        if not os.path.exists(image_path):
            debug_print(f"File does not exist: {image_path}")
            return []
        
        embedding = extract_image_embedding(image_path)
        num_to_get = min(num_matches, annoy_index.get_n_items())
        
        if num_to_get == 0:
            return []  # No images in the index yet
            
        indices, distances = annoy_index.get_nns_by_vector(embedding, num_to_get, include_distances=True)
        
        similar_images = []
        for i, idx in enumerate(indices):
            if idx < len(image_paths):  # Make sure the index is valid
                # Get just the filename
                filename = image_paths[idx]
                
                similar_images.append({"path": filename, "distance": float(distances[i])})
        
        return similar_images
    except Exception as e:
        debug_print(f"Error finding similar images: {str(e)}")
        return []
    
# The script expects an image path as the first argument
if len(sys.argv) < 2:
    debug_print("Usage: python image_similarity.py <image_path>")
    sys.exit(1)

uploaded_image_path = sys.argv[1]
debug_print(f"Processing image: {uploaded_image_path}")

# Find similar images
similar_images = find_similar_images(uploaded_image_path)

# Output ONLY the similar images as JSON to stdout
print(json.dumps(similar_images))