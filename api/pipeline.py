import cv2 
import numpy as np 
from ultralytics import YOLO

def load_models(det_path: str, cls_path: str):
    """
    Loads the YOLO models for object detection and image classification.
    
    Args:
        det_path (str): Path to the object detection model weights (e.g., best.pt).
        cls_path (str): Path to the classification model weights (e.g., classify_best.pt).
        
    Returns:
        tuple: A tuple containing the loaded detection model and classification model.
    """
    det_model = YOLO(det_path)
    cls_model = YOLO(cls_path)
    return det_model, cls_model 

def process_image(
        image: np.ndarray, 
        det_model,
        cls_model,
        pad: int = 10,
        det_conf: float = 0.30,
        min_crop_side: int = 48,
        lang: str = "uz" # YANGI PARAMETR: Default til O'zbek tili
):
    """
    Processes an image to detect nails/rings and classifies the condition of the nails.
    
    Args:
        image (np.ndarray): The input image loaded via OpenCV.
        det_model: The loaded YOLO object detection model.
        cls_model: The loaded YOLO classification model.
        pad (int): Padding in pixels to add around cropped nails for better classification.
        det_conf (float): Confidence threshold for the detection model.
        min_crop_side (int): Minimum acceptable side length (in pixels) for a cropped nail.
        lang (str): Language for the text drawn on the image ("uz" or "en").
        
    Returns:
        tuple: (img_det, img_final, warnings)
    """
    
    # --- Translations Dictionary ---
    texts = {
        "uz": {
            "ring": "Uzuk",
            "nail": "Tirnoq",
            "overgrown": "O'sgan",
            "painted": "Lakli"
        },
        "en": {
            "ring": "Ring",
            "nail": "Nail",
            "overgrown": "Overgrown",
            "painted": "Painted"
        }
    }
    # Get the selected language dictionary (fallback to 'uz' if invalid language is passed)
    t = texts.get(lang, texts["uz"])
    
    # Create two independent copies of the original image
    img_det = image.copy()   # Will contain ALL detections (1st model results)
    img_final = image.copy() # Will contain ONLY anomalies/warnings (Final output)
    warnings = []

    # 1. Run the Object Detection Model
    results = det_model(image, conf=det_conf, verbose=False)[0]

    if results.boxes is None or len(results.boxes) == 0:
        return img_det, img_final, warnings 
    
    boxes = results.boxes.xyxy.cpu().numpy()
    classes = results.boxes.cls.cpu().numpy()
    confs = results.boxes.conf.cpu().numpy()

    h, w = image.shape[:2]
    nail_crops = []
    nail_coords = []

    # Iterate through every detected object in the image
    for box, cls_id, det_score in zip(boxes, classes, confs):
        x1, y1, x2, y2 = map(int, box)
        label = results.names[int(cls_id)]

        # --- Handle Rings ---
        if label.lower()=="uzuk":
            # Note: We keep "type" standardized in English so the Frontend UI logic doesn't break,
            # but we pass the translated "label" for direct display if needed.
            warnings.append({"type": t["ring"], "score": float(det_score), "label": t["ring"]})
            
            for target_img in (img_det, img_final):
                cv2.rectangle(target_img, (x1, y1), (x2, y2), (0, 0, 255), 2)
                # Draw translated text
                cv2.putText(target_img, t["ring"], (x1, max(20, y1 - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 2)
            continue
            
        # --- Handle Nails ---
        if label.lower() =="tirnoq":
            cv2.rectangle(img_det, (x1, y1), (x2, y2), (255, 0, 0), 2) 
            cv2.putText(img_det, t["nail"], (x1, max(20, y1 - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 0, 0), 2)

            px1, py1 = max(0, x1 - pad), max(0, y1 - pad)
            px2, py2 = min(w, x2 + pad), min(h, y2 + pad)

            if px2 <= px1 or py2 <= py1:
                continue
            
            crop = image[py1:py2, px1:px2] 
            ch, cw = crop.shape[:2]

            if min(ch, cw) >= min_crop_side:
                nail_crops.append(crop)
                nail_coords.append((px1, py1, px2, py2))

    # 2. Run the Classification Model (Batch Inference)
    if nail_crops:
        cls_results = cls_model(nail_crops, verbose=False)
        
        for crop_res, (px1, py1, px2, py2) in zip(cls_results, nail_coords):
            top1_id = int(crop_res.probs.top1)
            cls_name = crop_res.names[top1_id]
            cls_conf  = float(crop_res.probs.top1conf)

            short_label = cls_name.lower()
            display_label = ""
            is_warning = False
            color = (0, 255, 0)
            
            # Map original labels to generalized warning types
            if cls_name.lower() =="o'sgan_tirnoq":
                short_label = t["overgrown"]              
                display_label = t["overgrown"]
                is_warning = True
                color = (0, 165, 255) # Orange
            elif cls_name.lower()=="lakli_tirnoq":
                short_label = t["painted"]
                display_label = t["painted"]
                is_warning = True
                color = (255, 0, 0)   # Blue

            # If the nail has an issue, record warning and draw on the FINAL image
            if is_warning:
                warnings.append({"type": short_label, "score": cls_conf, "label": display_label})
                cv2.rectangle(img_final, (px1, py1), (px2, py2), color, 2)
                
                # Format: "O'sgan - 0.98" or "Painted - 0.98"
                final_text = f"{display_label} - {cls_conf:.2f}"
                cv2.putText(img_final, final_text, (px1, max(20, py1 - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

    return img_det, img_final, warnings