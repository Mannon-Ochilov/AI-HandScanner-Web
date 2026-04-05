import cv2
import numpy as np
import base64
from django.core.files.base import ContentFile
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny  # Yangi
from django.views.decorators.csrf import csrf_exempt  # Yangi
from django.utils.decorators import method_decorator  # Yangi

from .pipeline import load_models, process_image
from .models import AnalysisResult

DET_MODEL = "api/models/det_model.pt"
CLS_MODEL = "api/models/cls_model.pt"
det_model, cls_model = load_models(DET_MODEL, CLS_MODEL)

# CSRF tekshiruvini chetlab o'tish (Bypass) uchun dekorator
@method_decorator(csrf_exempt, name='dispatch')
class AnalyzeHandView(APIView):
    
    # API hammaga ochiq bo'lishi va session (CSRF) tekshirilmasligi uchun:
    authentication_classes = [] 
    permission_classes = [AllowAny]

    def post(self, request):
        file = request.FILES.get('image')
        lang = request.data.get('lang', 'uz')

        if not file:
            return Response({"error": "Rasm yuklanmadi"}, status=400)

        # Rasmni xotiraga o'qish
        image_bytes = file.read()
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            return Response({"error": "Rasmni o'qib bo'lmadi"}, status=400)

        # Pipeline'dan ishlov berilgan rasmlarni qabul qilamiz
        img_det, img_final, warnings = process_image(img, det_model, cls_model, lang=lang)

        # OpenCV rasmlarini JPG buferiga o'tkazish
        _, buffer_det = cv2.imencode('.jpg', img_det)
        _, buffer_final = cv2.imencode('.jpg', img_final)

        # MA'LUMOTLAR BAZASIGA SAQLASH
        file.seek(0)
        record = AnalysisResult(language=lang, warnings=warnings)
        
        record.original_image.save(file.name, file, save=False)
        det_filename = f"det_{file.name}"
        final_filename = f"final_{file.name}"
        
        record.image_det.save(det_filename, ContentFile(buffer_det.tobytes()), save=False)
        record.image_final.save(final_filename, ContentFile(buffer_final.tobytes()), save=False)
        record.save()

        # Frontend uchun Base64
        img_det_base64 = base64.b64encode(buffer_det).decode('utf-8')
        img_final_base64 = base64.b64encode(buffer_final).decode('utf-8')

        return Response({
            "record_id": record.id,
            "warnings": warnings,
            "image_det_base64": f"data:image/jpeg;base64,{img_det_base64}",
            "image_final_base64": f"data:image/jpeg;base64,{img_final_base64}"
        })