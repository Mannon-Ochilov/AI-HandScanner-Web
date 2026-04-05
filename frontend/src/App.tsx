import React, { useState, useMemo, type DragEvent } from "react";
import {
  Container,
  Typography,
  Button,
  Box,
  Card,
  CardMedia,
  CardContent,
  Paper,
  Chip,
  Dialog,
  Snackbar,
  Alert,
  Fade,
  AppBar,
  Toolbar,
  IconButton,
  CssBaseline,
  Stepper,
  Step,
  StepLabel,
  Tooltip,
  useMediaQuery,
  Menu,
  MenuItem,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import {
  ThemeProvider,
  createTheme,
  type PaletteMode,
} from "@mui/material/styles";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ZoomInIcon from "@mui/icons-material/ZoomIn";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import DownloadIcon from "@mui/icons-material/Download";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import DocumentScannerIcon from "@mui/icons-material/DocumentScanner";
import TranslateIcon from "@mui/icons-material/Translate";

// --- TARJIMALAR LUG'ATI ---
const translations = {
  uz: {
    appTitle: "AI-HandScanner",
    steps: ["Rasm yuklash", "Tahlilga tayyorlash", "AI Tahlili", "Natija"],
    heroTitle: "Tirnoq va qo'l holatini tahlil qiling",
    heroSub:
      "AI ob'ektlarni aniqlash tizimi yordamida rasmlarni tezkor va aniq skanerlash",
    dropTitle: "Rasmni shu yerga tashlang",
    dropSub: "yoki qurilmangizdan faylni tanlang",
    btnSelect: "Kompyuterdan tanlash",
    supportText: "Qo'llab-quvvatlanadi: JPG, PNG, WEBP (Max: 5MB)",
    analyzing: "Tahlil qilinmoqda...",
    wait: "Kuting, AI modellar ishlayapti",
    preparedImg: "Tayyorlangan rasm",
    btnCancel: "Bekor qilish",
    btnStart: "Tahlilni boshlash",
    resTitle: "Tahlil natijalari",
    btnNew: "Yangi skanerlash",
    aiConclusion: "AI umumiy xulosasi",
    noDefects: "Hech qanday nuqson yoki o'zgarish topilmadi.",
    conditionDetected: "holati aniqlandi",
    origTitle: "Asl Rasm",
    origDesc: "Dastlabki yuklangan holat",
    yoloTitle: "Aniqlangan obyektlar",
    yoloDesc: "Aniqlangan barcha ob'ektlar",
    finalTitle: "Yakuniy natija",
    finalDesc: "Faqat anomaliyalar",
    download: "Yuklab olish",
    toastSuccess: "Tahlil muvaffaqiyatli yakunlandi!",
    toastError: "Tarmoq xatosi yoki server ishlamayapti.",
    toastReady: "Yangi tahlilga tayyor",
    themeLight: "Yorug' rejim",
    themeDark: "Qorong'u rejim",
  },
  en: {
    appTitle: "AI-HandScanner",
    steps: ["Upload Image", "Prepare", "AI Analysis", "Result"],
    heroTitle: "Analyze nail and hand condition",
    heroSub: "Fast and accurate image scanning using AI object detection",
    dropTitle: "Drop the image here",
    dropSub: "or select a file from your device",
    btnSelect: "Choose from computer",
    supportText: "Supported: JPG, PNG, WEBP (Max: 5MB)",
    analyzing: "Analyzing...",
    wait: "Please wait, AI models are processing",
    preparedImg: "Prepared image",
    btnCancel: "Cancel",
    btnStart: "Start Analysis",
    resTitle: "Analysis Results",
    btnNew: "New Scan",
    aiConclusion: "AI General Conclusion",
    noDefects: "No defects or changes found.",
    conditionDetected: "condition detected",
    origTitle: "Original Image",
    origDesc: "Initial uploaded state",
    yoloTitle: "Final Result",
    yoloDesc: "All detected objects",
    finalTitle: "Final Processing",
    finalDesc: "Only anomalies",
    download: "Download",
    toastSuccess: "Analysis completed successfully!",
    toastError: "Network error or server is down.",
    toastReady: "Ready for a new analysis",
    themeLight: "Light mode",
    themeDark: "Dark mode",
  },
};

type Language = "uz" | "en";

interface Warning {
  type: string;
  score: number;
}

interface ApiResponse {
  warnings: Warning[];
  image_det_base64: string;
  image_final_base64: string;
}

const App: React.FC = () => {
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");
  const [mode, setMode] = useState<PaletteMode>(
    prefersDarkMode ? "dark" : "light",
  );

  // Tillar uchun holat (state)
  const [lang, setLang] = useState<Language>("uz");
  const [langAnchor, setLangAnchor] = useState<null | HTMLElement>(null);
  const t = translations[lang]; // Faol til bo'yicha matnlarni olish

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultImageDet, setResultImageDet] = useState<string | null>(null);
  const [resultImageFinal, setResultImageFinal] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeStep, setActiveStep] = useState<number>(0);

  const [dragActive, setDragActive] = useState<boolean>(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error" | "info";
  }>({ open: false, message: "", severity: "info" });

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: { main: "#2563eb", light: "#3b82f6", dark: "#1d4ed8" },
          secondary: { main: "#ec4899" },
          background: {
            default: mode === "light" ? "#f8fafc" : "#0f172a",
            paper: mode === "light" ? "#ffffff" : "#1e293b",
          },
        },
        shape: { borderRadius: 16 },
        typography: {
          fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
          h4: { fontWeight: 800, letterSpacing: "-0.5px" },
          h6: { fontWeight: 700 },
          button: { textTransform: "none", fontWeight: 600 },
        },
        components: {
          MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
          MuiButton: {
            styleOverrides: {
              root: {
                borderRadius: "8px",
                padding: "8px 24px",
                boxShadow: "none",
                "&:hover": { boxShadow: "0 4px 12px rgba(37, 99, 235, 0.2)" },
              },
            },
          },
        },
      }),
    [mode],
  );

  const toggleColorMode = () =>
    setMode((prevMode) => (prevMode === "light" ? "dark" : "light"));

  const handleLanguageChange = (selectedLang: Language) => {
    setLang(selectedLang);
    setLangAnchor(null);
  };

  const handleFile = (file: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResultImageDet(null);
    setResultImageFinal(null);
    setWarnings([]);
    setActiveStep(1);
  };

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0])
      handleFile(e.dataTransfer.files[0]);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setActiveStep(2);
    const formData = new FormData();
    formData.append("image", selectedFile);
    formData.append("lang", lang);

    try {
      const response = await fetch("/api/analyze/", {
        method: "POST",
        body: formData,
      });
      if (response.ok) {
        const data: ApiResponse = await response.json();
        setResultImageDet(data.image_det_base64);
        setResultImageFinal(data.image_final_base64);
        setWarnings(data.warnings);
        setActiveStep(3);
        setToast({ open: true, message: t.toastSuccess, severity: "success" });
      } else {
        throw new Error("Server xatosi");
      }
    } catch (error) {
      console.error(error);
      setToast({ open: true, message: t.toastError, severity: "error" });
      setActiveStep(1);
    } finally {
      setLoading(false);
    }
  };

  const resetApp = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setResultImageDet(null);
    setResultImageFinal(null);
    setWarnings([]);
    setActiveStep(0);
    setToast({ open: true, message: t.toastReady, severity: "info" });
  };

  const downloadImage = (base64Data: string, filename: string) => {
    const link = document.createElement("a");
    link.href = base64Data;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const uniqueWarnings = Array.from(new Set(warnings.map((w) => w.type)));

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      {/* --- PRO HEADER --- */}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: "background.paper",
          color: "text.primary",
          borderBottom: "1px solid",
          borderColor: "divider",
          backdropFilter: "blur(8px)",
          backgroundColor:
            mode === "light"
              ? "rgba(255, 255, 255, 0.9)"
              : "rgba(30, 41, 59, 0.9)",
        }}
      >
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <Box
              sx={{
                background: "linear-gradient(135deg, #2563eb 0%, #ec4899 100%)",
                borderRadius: 2,
                p: 0.8,
                display: "flex",
              }}
            >
              <DocumentScannerIcon sx={{ color: "white" }} />
            </Box>
            <Typography
              variant="h6"
              component="div"
              sx={{
                fontWeight: 800,
                background: "linear-gradient(90deg, #2563eb, #ec4899)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {t.appTitle}
            </Typography>
          </Box>

          {/* Header Action Buttons (Language & Theme) */}
          <Box display="flex" alignItems="center" gap={1}>
            <Button
              color="inherit"
              onClick={(e) => setLangAnchor(e.currentTarget)}
              startIcon={<TranslateIcon />}
              sx={{ minWidth: 0, px: 1.5, fontWeight: "bold" }}
            >
              {lang.toUpperCase()}
            </Button>
            <Menu
              anchorEl={langAnchor}
              open={Boolean(langAnchor)}
              onClose={() => setLangAnchor(null)}
              elevation={3}
              sx={{ mt: 1 }}
            >
              <MenuItem
                selected={lang === "uz"}
                onClick={() => handleLanguageChange("uz")}
              >
                O'zbek
              </MenuItem>
              <MenuItem
                selected={lang === "en"}
                onClick={() => handleLanguageChange("en")}
              >
                English
              </MenuItem>
            </Menu>

            <Tooltip title={mode === "dark" ? t.themeLight : t.themeDark}>
              <IconButton onClick={toggleColorMode} color="inherit">
                {mode === "dark" ? <Brightness7Icon /> : <Brightness4Icon />}
              </IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      <Container
        maxWidth="lg"
        sx={{
          py: 6,
          minHeight: "90vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* --- PRO STEPPER --- */}
        <Box sx={{ width: "100%", mb: 6, maxWidth: "800px", mx: "auto" }}>
          <Stepper activeStep={activeStep} alternativeLabel>
            {t.steps.map((label) => (
              <Step key={label}>
                <StepLabel
                  sx={{
                    "& .MuiStepLabel-label": { mt: 1, fontWeight: 500 },
                    "& .MuiStepLabel-label.Mui-active": {
                      color: "primary.main",
                      fontWeight: 700,
                    },
                  }}
                >
                  {label}
                </StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>

        {/* --- UPLOAD SECTION --- */}
        {activeStep < 3 && (
          <Fade in={true} timeout={800}>
            <Box
              sx={{
                flexGrow: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              {!previewUrl && (
                <Box textAlign="center" mb={4}>
                  <Typography variant="h4" gutterBottom color="text.primary">
                    {t.heroTitle}
                  </Typography>
                  <Typography variant="subtitle1" color="text.secondary">
                    {t.heroSub}
                  </Typography>
                </Box>
              )}

              <Grid
                container
                spacing={4}
                justifyContent="center"
                sx={{ width: "100%" }}
              >
                <Grid size={{ xs: 12, md: previewUrl ? 6 : 8 }}>
                  <Paper
                    elevation={0}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    sx={{
                      p: 5,
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      alignItems: "center",
                      border: "2px dashed",
                      borderColor: dragActive ? "primary.main" : "divider",
                      bgcolor: dragActive
                        ? mode === "light"
                          ? "rgba(37, 99, 235, 0.04)"
                          : "rgba(37, 99, 235, 0.1)"
                        : "background.paper",
                      transition: "all 0.3s ease",
                      cursor: "pointer",
                      "&:hover": {
                        borderColor: "primary.main",
                        boxShadow:
                          mode === "light"
                            ? "0 12px 32px rgba(0,0,0,0.05)"
                            : "0 12px 32px rgba(0,0,0,0.4)",
                      },
                      minHeight: previewUrl ? "350px" : "300px",
                    }}
                    onClick={() =>
                      !previewUrl &&
                      document.getElementById("file-input")?.click()
                    }
                  >
                    <Box
                      sx={{
                        width: 80,
                        height: 80,
                        borderRadius: "50%",
                        bgcolor: mode === "light" ? "#f1f5f9" : "#334155",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mb: 3,
                        transition: "transform 0.3s",
                        ...(dragActive && {
                          transform: "scale(1.1)",
                          bgcolor: "primary.light",
                          color: "white",
                        }),
                      }}
                    >
                      <CloudUploadOutlinedIcon
                        sx={{
                          fontSize: 40,
                          color: dragActive ? "white" : "primary.main",
                        }}
                      />
                    </Box>
                    <Typography
                      variant="h6"
                      fontWeight="600"
                      gutterBottom
                      align="center"
                    >
                      {t.dropTitle}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      mb={3}
                      align="center"
                    >
                      {t.dropSub}
                    </Typography>
                    <Button
                      component="label"
                      variant="contained"
                      size="large"
                      onClick={(e) => e.stopPropagation()}
                      sx={{ px: 4, py: 1.2 }}
                    >
                      {t.btnSelect}
                      <input
                        type="file"
                        hidden
                        accept="image/jpeg, image/png, image/webp"
                        onChange={(e) => {
                          if (e.target.files?.[0])
                            handleFile(e.target.files[0]);
                          e.target.value = "";
                        }}
                      />
                    </Button>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ mt: 3 }}
                    >
                      {t.supportText}
                    </Typography>
                  </Paper>
                </Grid>

                {/* --- PREVIEW SECTION --- */}
                {previewUrl && (
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Card
                      elevation={0}
                      sx={{
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        border: "1px solid",
                        borderColor: "divider",
                        boxShadow:
                          mode === "light"
                            ? "0 12px 32px rgba(0,0,0,0.05)"
                            : "none",
                      }}
                    >
                      <Box
                        sx={{
                          position: "relative",
                          flexGrow: 1,
                          bgcolor: mode === "light" ? "#f8fafc" : "#000",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                          minHeight: "300px",
                          p: 2,
                        }}
                      >
                        <img
                          src={previewUrl}
                          alt="Preview"
                          style={{
                            maxWidth: "100%",
                            maxHeight: "350px",
                            objectFit: "contain",
                            borderRadius: 8,
                            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                          }}
                        />

                        {loading && (
                          <Box
                            sx={{
                              position: "absolute",
                              inset: 0,
                              bgcolor: "rgba(15, 23, 42, 0.7)",
                              backdropFilter: "blur(4px)",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "white",
                              zIndex: 10,
                            }}
                          >
                            <AnalyticsIcon
                              sx={{
                                fontSize: 50,
                                mb: 2,
                                animation: "pulse 1.5s infinite",
                                "@keyframes pulse": {
                                  "0%": { transform: "scale(1)", opacity: 1 },
                                  "50%": {
                                    transform: "scale(1.2)",
                                    opacity: 0.7,
                                  },
                                  "100%": { transform: "scale(1)", opacity: 1 },
                                },
                              }}
                            />
                            <Typography variant="h6" fontWeight="bold">
                              {t.analyzing}
                            </Typography>
                            <Typography
                              variant="body2"
                              sx={{ opacity: 0.8, mt: 1 }}
                            >
                              {t.wait}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                      <CardContent
                        sx={{
                          borderTop: "1px solid",
                          borderColor: "divider",
                          bgcolor: "background.paper",
                        }}
                      >
                        <Box
                          display="flex"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Typography
                            variant="subtitle2"
                            color="text.secondary"
                          >
                            {t.preparedImg}
                          </Typography>
                          <Box display="flex" gap={1.5}>
                            <Button
                              variant="outlined"
                              color="inherit"
                              disabled={loading}
                              onClick={resetApp}
                            >
                              {t.btnCancel}
                            </Button>
                            <Button
                              variant="contained"
                              color="primary"
                              disabled={loading}
                              onClick={handleUpload}
                              startIcon={<AnalyticsIcon />}
                            >
                              {t.btnStart}
                            </Button>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                )}
              </Grid>
            </Box>
          </Fade>
        )}

        {/* --- RESULT SECTION --- */}
        {activeStep === 3 &&
          resultImageDet &&
          resultImageFinal &&
          previewUrl && (
            <Fade in={true}>
              <Box>
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={4}
                >
                  <Typography variant="h5" fontWeight="800">
                    {t.resTitle}
                  </Typography>
                  <Button
                    variant="outlined"
                    startIcon={<RestartAltIcon />}
                    onClick={resetApp}
                  >
                    {t.btnNew}
                  </Button>
                </Box>

                {/* XULOSA BO'LIMI */}
                <Paper
                  elevation={0}
                  sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 3,
                    overflow: "hidden",
                    mb: 4,
                  }}
                >
                  <Box
                    bgcolor={
                      theme.palette.mode === "dark"
                        ? "rgba(37, 99, 235, 0.2)"
                        : "rgba(37, 99, 235, 0.05)"
                    }
                    p={2}
                    px={3}
                    borderBottom="1px solid"
                    borderColor="divider"
                  >
                    <Typography
                      variant="subtitle1"
                      fontWeight="bold"
                      display="flex"
                      alignItems="center"
                      gap={1}
                      color="primary.main"
                    >
                      <AnalyticsIcon fontSize="small" /> {t.aiConclusion}
                    </Typography>
                  </Box>
                  <Box p={3} display="flex" gap={1.5} flexWrap="wrap">
                    {uniqueWarnings.length === 0 ? (
                      <Chip
                        icon={<CheckCircleOutlineIcon />}
                        label={t.noDefects}
                        color="success"
                        sx={{
                          px: 1,
                          py: 2.5,
                          borderRadius: 2,
                          fontSize: "0.95rem",
                        }}
                      />
                    ) : (
                      uniqueWarnings.map((type, index) => (
                        <Chip
                          key={index}
                          icon={<WarningAmberIcon />}
                          label={`${type.toUpperCase()} ${t.conditionDetected}`}
                          color={"warning"}
                          variant="outlined"
                          sx={{
                            fontWeight: "bold",
                            px: 1,
                            py: 2.5,
                            borderRadius: 2,
                            fontSize: "0.95rem",
                          }}
                        />
                      ))
                    )}
                  </Box>
                </Paper>

                <Grid container spacing={3} alignItems="stretch">
                  {[
                    {
                      title: t.origTitle,
                      desc: t.origDesc,
                      img: previewUrl,
                      name: "original.jpg",
                    },
                    {
                      title: t.yoloTitle,
                      desc: t.yoloDesc,
                      img: resultImageDet,
                      name: "detection.jpg",
                    },
                    {
                      title: t.finalTitle,
                      desc: t.finalDesc,
                      img: resultImageFinal,
                      name: "final.jpg",
                    },
                  ].map((item, i) => (
                    <Grid size={{ xs: 12, md: 4 }} key={i}>
                      <Card
                        elevation={0}
                        sx={{
                          borderRadius: 3,
                          border: "1px solid",
                          borderColor: "divider",
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                        }}
                      >
                        <Box
                          sx={{
                            position: "relative",
                            flexGrow: 1,
                            bgcolor: mode === "dark" ? "#000" : "#f1f5f9",
                            cursor: "zoom-in",
                            "&:hover .zoom": { opacity: 1 },
                            minHeight: "250px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            p: 1,
                          }}
                          onClick={() => setZoomedImage(item.img)}
                        >
                          <CardMedia
                            component="img"
                            image={item.img}
                            sx={{
                              maxHeight: 300,
                              objectFit: "contain",
                              borderRadius: 2,
                            }}
                          />
                          <Box
                            className="zoom"
                            sx={{
                              position: "absolute",
                              inset: 0,
                              bgcolor: "rgba(0,0,0,0.4)",
                              opacity: 0,
                              transition: "0.3s",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: 2,
                            }}
                          >
                            <ZoomInIcon sx={{ color: "white", fontSize: 48 }} />
                          </Box>
                        </Box>
                        <CardContent
                          sx={{
                            borderTop: "1px solid",
                            borderColor: "divider",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            py: 1.5,
                          }}
                        >
                          <Box>
                            <Typography variant="subtitle2" fontWeight="bold">
                              {item.title}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {item.desc}
                            </Typography>
                          </Box>
                          <Tooltip title={t.download}>
                            <IconButton
                              onClick={() => downloadImage(item.img, item.name)}
                              color="primary"
                              size="small"
                              sx={{
                                bgcolor:
                                  mode === "light"
                                    ? "rgba(37, 99, 235, 0.1)"
                                    : "rgba(37, 99, 235, 0.2)",
                              }}
                            >
                              <DownloadIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            </Fade>
          )}
      </Container>

      <Dialog
        open={!!zoomedImage}
        onClose={() => setZoomedImage(null)}
        maxWidth="lg"
        PaperProps={{ sx: { bgcolor: "transparent", boxShadow: "none" } }}
      >
        <img
          src={zoomedImage || ""}
          alt="Zoomed"
          style={{
            display: "block",
            maxWidth: "100%",
            maxHeight: "90vh",
            borderRadius: 12,
            objectFit: "contain",
          }}
        />
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast({ ...toast, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setToast({ ...toast, open: false })}
          severity={toast.severity}
          variant="filled"
          sx={{ width: "100%", borderRadius: 2 }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
};

export default App;
