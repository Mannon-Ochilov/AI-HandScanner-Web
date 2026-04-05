from django.db import models

class AnalysisResult(models.Model):
    # Rasmlarni saqlash
    original_image = models.ImageField(upload_to='analysis/originals/', verbose_name="Asl rasm")
    image_det = models.ImageField(upload_to='analysis/detections/', verbose_name="Detection rasmi", null=True, blank=True)
    image_final = models.ImageField(upload_to='analysis/finals/', verbose_name="Final rasm", null=True, blank=True)
    
    # Ma'lumotlar
    language = models.CharField(max_length=10, default='uz', verbose_name="Til")
    warnings = models.JSONField(default=list, verbose_name="Xulosalar (Anomaliyalar)")
    
    # Vaqt
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Tekshirilgan vaqt")

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Tekshiruv #{self.id} | Vaqt: {self.created_at.strftime('%Y-%m-%d %H:%M')}"