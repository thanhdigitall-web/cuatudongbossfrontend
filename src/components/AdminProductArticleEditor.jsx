import React, { useState, useEffect, useRef, useImperativeHandle } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Eye,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Image,
  Link as LinkIcon,
  Video,
  Table,
  Undo,
  Redo,
  Code,
  Highlighter,
  Palette,
  Upload,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  X,
  Search,
  Check,
  Maximize2,
  Minimize2,
  Trash2,
  Plus,
  Minus,
  Sparkles,
  ChevronUp,
  ArrowLeft,
  Package,
  Loader2
} from "lucide-react";
import { extractArticleFirstParagraph } from "../utils/productDescriptionHelper";
import { getProductSlug } from "../utils/slug.js";
import "./AdminProductArticleEditor.css";

const AdminProductArticleEditor = React.forwardRef(function AdminProductArticleEditor({
  showToast,
  initialProductCode,
  onBackToProducts,
  dbProducts = [],
  onSelectProduct
}, ref) {
  const [selectedProductCode, setSelectedProductCode] = useState(
    initialProductCode || dbProducts[0]?.code || "NEW"
  );
  const [articlesList, setArticlesList] = useState([]);
  const [activeArticle, setActiveArticle] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);

  // Build options strictly from real products in database
  const availableProductOptions = React.useMemo(() => {
    if (!Array.isArray(dbProducts)) return [];
    return dbProducts
      .filter((dp) => dp && dp.code)
      .map((dp) => ({
        code: dp.code,
        title: dp.title || dp.code,
        category: dp.category || "cuacuon"
      }));
  }, [dbProducts]);

  const currentProductInfo = React.useMemo(() => {
    if (selectedProductCode === "NEW") {
      return { code: "NEW", title: "Sản phẩm mới" };
    }
    const matched = availableProductOptions.find(
      (p) => p.code?.toUpperCase() === selectedProductCode?.toUpperCase()
    );
    if (matched) return matched;
    return {
      code: selectedProductCode || activeArticle?.productCode || "",
      title: activeArticle?.productTitle || selectedProductCode || "Sản phẩm"
    };
  }, [selectedProductCode, availableProductOptions, activeArticle?.productCode, activeArticle?.productTitle]);

  const selectedCodeRef = useRef(selectedProductCode);
  selectedCodeRef.current = selectedProductCode;

  useEffect(() => {
    if (initialProductCode && initialProductCode !== selectedProductCode) {
      selectedCodeRef.current = initialProductCode;
      setSelectedProductCode(initialProductCode);
      handleSelectProduct(initialProductCode);
    }
  }, [initialProductCode]);

  // Editor states
  const editorRef = useRef(null);
  const [isCodeView, setIsCodeView] = useState(false);
  const [rawHtmlContent, setRawHtmlContent] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Modals for inserting media & table
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageModalData, setImageModalData] = useState({
    url: "",
    alt: "",
    caption: "",
    align: "align-center", // 'align-center' | 'align-left' | 'align-right'
    width: "85%"
  });
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkModalData, setLinkModalData] = useState({
    url: "",
    text: "",
    openNewTab: true
  });

  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videoModalData, setVideoModalData] = useState({ url: "" });

  const [showTableModal, setShowTableModal] = useState(false);
  const [tableModalData, setTableModalData] = useState({ rows: 4, cols: 2, hasHeader: true });

  // Selected image resize & alignment floating toolbar states
  const [selectedImgEl, setSelectedImgEl] = useState(null);
  const [selectedImgSize, setSelectedImgSize] = useState("85%");
  const [imgToolbarPos, setImgToolbarPos] = useState(null);

  const cleanImgSelectionAttrs = (html) => {
    if (!html || typeof html !== "string") return html || "";
    return html
      .replace(/\s*class="([^"]*)\bimg-selected\b([^"]*)"/g, (_, p1, p2) => {
        const remaining = (p1 + " " + p2).trim().replace(/\s+/g, " ");
        return remaining ? ` class="${remaining}"` : "";
      })
      .replace(/\s*data-selected="true"/g, "");
  };

  const clearImageSelection = () => {
    if (selectedImgEl) {
      selectedImgEl.classList.remove("img-selected");
      selectedImgEl.removeAttribute("data-selected");
    }
    setSelectedImgEl(null);
    setImgToolbarPos(null);
  };

  const syncToolbarPos = (imgEl) => {
    if (!imgEl) return;
    const rect = imgEl.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      clearImageSelection();
      return;
    }
    setImgToolbarPos({
      top: Math.max(12, rect.top - 56),
      left: rect.left + rect.width / 2
    });
  };

  useEffect(() => {
    if (!selectedImgEl) return;
    const handleWindowChange = () => syncToolbarPos(selectedImgEl);
    window.addEventListener("scroll", handleWindowChange, true);
    window.addEventListener("resize", handleWindowChange);
    return () => {
      window.removeEventListener("scroll", handleWindowChange, true);
      window.removeEventListener("resize", handleWindowChange);
    };
  }, [selectedImgEl]);

  // Secondary keyword input state
  const [newKeywordInput, setNewKeywordInput] = useState("");

  const buildDefaultSeoForProduct = (productTitle, productCode, contentHtml = "") => {
    const cleanTitle = (productTitle || productCode || "Sản phẩm BOSS Đà Nẵng").trim();
    const productSlug = getProductSlug({ title: cleanTitle, code: productCode });
    const excerpt = extractArticleFirstParagraph(contentHtml || "");
    return {
      title: cleanTitle,
      description:
        excerpt ||
        `${cleanTitle} chính hãng tại BOSS Đà Nẵng. Khảo sát đo đạc tận nơi miễn phí, bảo hành uy tín.`,
      focusKeyword: cleanTitle,
      secondaryKeywords: [productCode ? productCode.toLowerCase() : "", "boss đà nẵng"].filter(Boolean),
      slug: productSlug,
      imageAlt: cleanTitle,
      canonicalUrl: `https://danangdoor.com/san-pham/${productSlug}`
    };
  };

  // Helper to sanitize article content and replace obsolete auditorium photo with real product image
  const sanitizeArticle = (art, targetCode = null) => {
    if (!art) return { sanitized: art, hasChanged: false };
    const code = (targetCode || art.productCode || "").toUpperCase();
    const prod = (dbProducts || []).find((p) => p.code?.toUpperCase() === code);
    const realImg =
      (Array.isArray(prod?.images) && prod.images[0]) ||
      prod?.image ||
      "";

    let content = art.content || "";
    let hasChanged = false;

    if (realImg && content.includes("photo-1558008258-3256797b43f3")) {
      content = content.replace(
        /https:\/\/images\.unsplash\.com\/photo-1558008258-3256797b43f3[^\s"']*/g,
        realImg
      );
      hasChanged = true;
    }

    let uploadedImages = Array.isArray(art.uploadedImages) ? [...art.uploadedImages] : [];
    if (uploadedImages.some((img) => img && img.includes("photo-1558008258-3256797b43f3"))) {
      uploadedImages = uploadedImages
        .map((img) => (img && img.includes("photo-1558008258-3256797b43f3") ? realImg : img))
        .filter(Boolean);
      uploadedImages = Array.from(new Set(uploadedImages));
      hasChanged = true;
    }

    return {
      sanitized: {
        ...art,
        content,
        uploadedImages
      },
      hasChanged
    };
  };

  // Load articles from Backend or LocalStorage on mount
  useEffect(() => {
    loadArticles();
  }, []);

  // When dbProducts updates, ensure articles and activeArticle are sanitized with real images
  useEffect(() => {
    if (dbProducts && dbProducts.length > 0) {
      setArticlesList((prevList) => {
        if (!Array.isArray(prevList)) return prevList;
        return prevList.map((art) => sanitizeArticle(art, art.productCode).sanitized);
      });
      setActiveArticle((prev) => {
        if (!prev) return prev;
        const { sanitized, hasChanged } = sanitizeArticle(prev, prev.productCode);
        if (hasChanged) {
          if (editorRef.current && !isCodeView) {
            editorRef.current.innerHTML = sanitized.content;
          }
          setRawHtmlContent(sanitized.content);
        }
        return sanitized;
      });
    }
  }, [dbProducts]);

  const loadArticles = async () => {
    setLoading(true);
    let loaded = null;

    // 1. Try Backend API
    if (import.meta.env.VITE_API_URL) {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/product-articles`);
        const json = await res.json();
        if (json.success && json.data && json.data.length > 0) {
          loaded = json.data;
        }
      } catch (e) {
        console.log("Could not load product articles from API:", e.message);
      }
    }

    // 2. Try LocalStorage
    const localRaw = localStorage.getItem("boss_admin_product_articles");
    let localList = null;
    if (localRaw) {
      try {
        localList = JSON.parse(localRaw);
      } catch (e) {
        console.error(e);
      }
    }

    if (!loaded && Array.isArray(localList)) {
      loaded = localList;
    } else if (Array.isArray(loaded) && Array.isArray(localList)) {
      // Keep any newer local edits that haven't synced to server yet
      loaded = loaded.map((apiItem) => {
        const localItem = localList.find(
          (l) => l.productCode?.toUpperCase() === apiItem.productCode?.toUpperCase()
        );
        if (!localItem) return apiItem;
        const apiTime = apiItem.updatedAt ? new Date(apiItem.updatedAt).getTime() : 0;
        const localTime = localItem.updatedAt ? new Date(localItem.updatedAt).getTime() : 0;
        return localTime > apiTime ? localItem : apiItem;
      });
    }

    // 3. No default static seed: start clean with empty list if neither DB nor localStorage has articles
    if (!loaded || !Array.isArray(loaded)) {
      loaded = [];
    }

    // Sanitize all loaded articles
    const needsBackendSync = [];
    if (Array.isArray(loaded)) {
      loaded = loaded.map((art) => {
        const { sanitized, hasChanged } = sanitizeArticle(art, art.productCode);
        if (hasChanged) {
          needsBackendSync.push(sanitized);
        }
        return sanitized;
      });

      try {
        localStorage.setItem("boss_admin_product_articles", JSON.stringify(loaded));
      } catch (e) {
        console.error(e);
      }

      // Proactively sync sanitized articles back to MongoDB so remote DB is cleaned permanently
      if (needsBackendSync.length > 0 && import.meta.env.VITE_API_URL) {
        needsBackendSync.forEach((artToSync) => {
          fetch(`${import.meta.env.VITE_API_URL}/api/product-articles`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(artToSync)
          }).catch((err) => console.log("Auto sync sanitized article error:", err));
        });
      }
    }

    setArticlesList(loaded);

    // Set initial active article
    const targetCode = selectedCodeRef.current || "NEW";
    if (targetCode === "NEW") {
      const newArt = {
        productCode: "NEW",
        productTitle: "Sản phẩm mới",
        category: "cuacuon",
        status: "draft",
        content: `<h2>1. Giới thiệu tổng quan về sản phẩm</h2>\n<p>Nhập nội dung bài viết chi tiết tại đây...</p>`,
        uploadedImages: [],
        seo: {
          title: `Sản phẩm mới | Boss Đà Nẵng`,
          description: `Thông tin chi tiết, cấu tạo và bảng thông số kỹ thuật.`,
          focusKeyword: "cửa cuốn đà nẵng",
          secondaryKeywords: ["báo giá đà nẵng"],
          slug: "san-pham-moi",
          imageAlt: "Sản phẩm mới BossDoor",
          canonicalUrl: ""
        }
      };
      setActiveArticle(newArt);
      setRawHtmlContent(newArt.content);
    } else {
      const found = loaded.find(
        (a) => a.productCode?.toUpperCase() === targetCode.toUpperCase()
      );
      if (found) {
        const { sanitized } = sanitizeArticle(found, found.productCode);
        setActiveArticle(JSON.parse(JSON.stringify(sanitized)));
        setRawHtmlContent(sanitized.content || "");
      } else {
        const productInfo = availableProductOptions.find(
          (p) => p.code?.toUpperCase() === targetCode.toUpperCase()
        ) || {
          title: `Sản phẩm ${targetCode}`,
          category: "cuacuon"
        };
        const newArt = {
          productCode: targetCode,
          productTitle: productInfo.title,
          category: productInfo.category,
          status: "draft",
          content: `<h2>1. Giới thiệu tổng quan về ${productInfo.title}</h2>\n<p>Nhập nội dung bài viết chi tiết tại đây...</p>`,
          uploadedImages: [],
          seo: buildDefaultSeoForProduct(productInfo.title, targetCode)
        };
        setActiveArticle(newArt);
        setRawHtmlContent(newArt.content);
      }
    }

    setLoading(false);
  };

  // Sync editor content when active article changes
  useEffect(() => {
    if (activeArticle && editorRef.current && !isCodeView) {
      editorRef.current.innerHTML = activeArticle.content || "";
    }
    if (activeArticle) {
      setRawHtmlContent(activeArticle.content || "");
    }
  }, [activeArticle?.productCode]);

  // Handle switching product dropdown
  const handleSelectProduct = (code) => {
    clearImageSelection();
    // Save current editor content before switching
    if (editorRef.current && activeArticle && !isCodeView) {
      activeArticle.content = cleanImgSelectionAttrs(editorRef.current.innerHTML);
    }

    setSelectedProductCode(code);
    if (onSelectProduct) {
      onSelectProduct(code);
    }
    const existing = articlesList.find((a) => a.productCode.toUpperCase() === code.toUpperCase());

    if (code === "NEW") {
      const newArt = {
        productCode: "NEW",
        productTitle: "Sản phẩm mới",
        category: "cuacuon",
        status: "draft",
        content: `<h2>1. Giới thiệu tổng quan về sản phẩm</h2>\n<p>Nhập nội dung bài viết chi tiết tại đây...</p>`,
        uploadedImages: [],
        seo: {
          title: `Sản phẩm mới | Boss Đà Nẵng`,
          description: `Thông tin chi tiết, cấu tạo và bảng thông số kỹ thuật.`,
          focusKeyword: "cửa cuốn đà nẵng",
          secondaryKeywords: ["báo giá đà nẵng"],
          slug: "san-pham-moi",
          imageAlt: "Sản phẩm mới BossDoor",
          canonicalUrl: ""
        }
      };
      setActiveArticle(newArt);
      setRawHtmlContent(newArt.content);
      return;
    }

    if (existing) {
      const { sanitized } = sanitizeArticle(existing, code);
      setActiveArticle(JSON.parse(JSON.stringify(sanitized)));
      setRawHtmlContent(sanitized.content || "");
    } else {
      // Create or carry over draft template for this exact product
      const productInfo = availableProductOptions.find(
        (p) => p.code?.toUpperCase() === code?.toUpperCase()
      ) || {
        title: `Sản phẩm ${code}`,
        category: "cuacuon"
      };
      const defaultPlaceholder = `<h2>1. Giới thiệu tổng quan về sản phẩm</h2>\n<p>Nhập nội dung bài viết chi tiết tại đây...</p>`;
      const previousNewHtml =
        activeArticle?.productCode === "NEW" &&
        activeArticle?.content &&
        activeArticle.content.trim() !== defaultPlaceholder.trim()
          ? activeArticle.content
          : `<h2>1. Giới thiệu tổng quan về ${productInfo.title}</h2>\n<p>Nhập nội dung bài viết chi tiết tại đây...</p>`;

      const newArt = {
        productCode: code,
        productTitle: productInfo.title,
        category: productInfo.category,
        status: "draft",
        content: previousNewHtml,
        uploadedImages: activeArticle?.productCode === "NEW" ? (activeArticle.uploadedImages || []) : [],
        seo: buildDefaultSeoForProduct(productInfo.title, code, previousNewHtml)
      };

      setActiveArticle(newArt);
      setRawHtmlContent(newArt.content);
    }
  };

  // EXEC COMMAND HELPER FOR WYSIWYG
  const executeCommand = (command, value = null) => {
    if (isCodeView) return;
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
      handleEditorChange();
    }
  };

  // Update state whenever content changes in editor
  const handleEditorChange = () => {
    if (!editorRef.current) return;
    const html = cleanImgSelectionAttrs(editorRef.current.innerHTML);
    setRawHtmlContent(html);
    setActiveArticle((prev) => ({ ...prev, content: html }));
  };

  // Toggle Code View (HTML source)
  const toggleCodeView = () => {
    clearImageSelection();
    if (isCodeView) {
      // Switching from code to WYSIWYG
      if (editorRef.current) {
        editorRef.current.innerHTML = rawHtmlContent;
      }
      setIsCodeView(false);
    } else {
      // Switching from WYSIWYG to code
      if (editorRef.current) {
        setRawHtmlContent(cleanImgSelectionAttrs(editorRef.current.innerHTML));
      }
      setIsCodeView(true);
    }
  };

  // Click on any image inside article editor to open resize/align toolbar
  const handleEditorClick = (e) => {
    const target = e.target;
    if (target && target.tagName === "IMG") {
      e.stopPropagation();
      if (selectedImgEl && selectedImgEl !== target) {
        selectedImgEl.classList.remove("img-selected");
        selectedImgEl.removeAttribute("data-selected");
      }
      target.classList.add("img-selected");
      target.setAttribute("data-selected", "true");
      setSelectedImgEl(target);

      const parentFig = target.closest("figure");
      const figWidth =
        parentFig && parentFig.style.width && parentFig.style.width !== "100%"
          ? parentFig.style.width
          : "";
      const currentWidth =
        figWidth ||
        (parentFig && parentFig.style.maxWidth) ||
        target.style.width ||
        target.style.maxWidth ||
        "100%";
      setSelectedImgSize(currentWidth);
      syncToolbarPos(target);
    } else if (selectedImgEl && !e.target.closest(".product-img-resizer-toolbar")) {
      clearImageSelection();
    }
  };

  const handleResizeSelectedImg = (sizePercent) => {
    if (!selectedImgEl) return;
    const parentFig = selectedImgEl.closest("figure");
    if (parentFig) {
      parentFig.style.width = sizePercent;
      parentFig.style.maxWidth = "100%";
      selectedImgEl.style.width = "100%";
      selectedImgEl.style.maxWidth = "100%";
      selectedImgEl.style.height = "auto";
    } else {
      selectedImgEl.style.width = sizePercent;
      selectedImgEl.style.maxWidth = "100%";
      selectedImgEl.style.height = "auto";
    }
    setSelectedImgSize(sizePercent);
    handleEditorChange();
    setTimeout(() => syncToolbarPos(selectedImgEl), 30);
  };

  const handleStepSelectedImgSize = (deltaPercent) => {
    if (!selectedImgEl) return;
    const parentFig = selectedImgEl.closest("figure");
    const figWidth =
      parentFig && parentFig.style.width && parentFig.style.width !== "100%"
        ? parentFig.style.width
        : "";
    const raw =
      figWidth ||
      (parentFig && parentFig.style.maxWidth) ||
      selectedImgEl.style.width ||
      "100";
    let currentVal = parseInt(raw, 10);
    if (isNaN(currentVal)) currentVal = 100;
    const nextVal = Math.min(100, Math.max(15, currentVal + deltaPercent));
    handleResizeSelectedImg(`${nextVal}%`);
  };

  const handleAlignSelectedImg = (align) => {
    if (!selectedImgEl) return;
    const parentFig = selectedImgEl.closest("figure");
    if (parentFig) {
      parentFig.classList.remove("align-left", "align-center", "align-right");
      parentFig.classList.add(`align-${align}`);
      parentFig.style.float = "";
      parentFig.style.margin = "";
    } else {
      if (align === "center") {
        selectedImgEl.style.display = "block";
        selectedImgEl.style.margin = "16px auto";
        selectedImgEl.style.float = "none";
      } else if (align === "left") {
        selectedImgEl.style.display = "inline-block";
        selectedImgEl.style.margin = "10px 18px 10px 0";
        selectedImgEl.style.float = "left";
      } else if (align === "right") {
        selectedImgEl.style.display = "inline-block";
        selectedImgEl.style.margin = "10px 0 10px 18px";
        selectedImgEl.style.float = "right";
      }
    }
    handleEditorChange();
    setTimeout(() => syncToolbarPos(selectedImgEl), 30);
  };

  const handleDeleteSelectedImg = () => {
    if (!selectedImgEl) return;
    const parentFig = selectedImgEl.closest("figure");
    if (parentFig) {
      parentFig.remove();
    } else {
      selectedImgEl.remove();
    }
    clearImageSelection();
    handleEditorChange();
    if (showToast) showToast("🗑️ Đã xóa hình ảnh khỏi bài viết");
  };

  // Clean HTML on paste (from Word)
  const handlePaste = (e) => {
    // If not in code view, allow paste but clean messy mso styles
    setTimeout(() => {
      handleEditorChange();
    }, 50);
  };

  // Helper to read file as DataURL (Base64)
  const readFileAsDataUrl = (inputFile) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => resolve(event.target.result);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(inputFile);
    });
  };

  // INSERT IMAGE MODAL HANDLERS
  const handleUploadLocalImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so user can re-select same file if needed
    e.target.value = "";

    setIsUploadingImage(true);
    let uploadedUrl = null;

    // 1. Try uploading to Backend Server
    try {
      const backendBase = import.meta.env.VITE_API_URL || "";
      const uploadEndpoint = backendBase ? `${backendBase}/api/upload` : "/api/upload";

      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(uploadEndpoint, {
        method: "POST",
        body: formData
      });

      const contentType = res.headers.get("content-type") || "";
      if (res.ok && contentType.includes("application/json")) {
        const json = await res.json();
        if (json.success && json.url) {
          uploadedUrl = json.url.startsWith("http")
            ? json.url
            : `${backendBase}${json.url}`;
          if (showToast) showToast("🎉 Đã tải ảnh lên máy chủ thành công!");
        }
      } else {
        console.warn("Upload server returned non-JSON, falling back to Base64.");
      }
    } catch (err) {
      console.warn("Backend upload network error, falling back to Base64:", err.message);
    }

    // 2. Seamless fallback to Base64 DataURL if Backend is offline or returned HTML/error
    if (!uploadedUrl) {
      try {
        uploadedUrl = await readFileAsDataUrl(file);
        if (showToast) {
          showToast("✨ Đã nạp ảnh trực tiếp vào bài viết thành công!");
        }
      } catch (readErr) {
        console.error("FileReader error:", readErr);
        alert("Không thể đọc file ảnh: " + readErr.message);
      }
    }

    if (uploadedUrl) {
      setImageModalData((prev) => ({ ...prev, url: uploadedUrl }));

      // Also track in activeArticle.uploadedImages
      setActiveArticle((prev) => ({
        ...prev,
        uploadedImages: Array.from(new Set([...(prev.uploadedImages || []), uploadedUrl]))
      }));
    }

    setIsUploadingImage(false);
  };

  const confirmInsertImage = () => {
    if (!imageModalData.url.trim()) {
      alert("Vui lòng nhập đường dẫn ảnh hoặc tải ảnh lên từ máy tính.");
      return;
    }

    const figureHtml = `
<figure class="editor-image-figure ${imageModalData.align}" style="width: ${imageModalData.width}; max-width: 100%;">
  <img src="${imageModalData.url}" alt="${imageModalData.alt || activeArticle?.title || 'Hình ảnh sản phẩm'}" />
  ${imageModalData.caption ? `<figcaption>${imageModalData.caption}</figcaption>` : ""}
</figure><p></p>`;

    executeCommand("insertHTML", figureHtml);
    setShowImageModal(false);
    setImageModalData({ url: "", alt: "", caption: "", align: "align-center", width: "85%" });
  };

  // DELETE SINGLE IMAGE FROM UPLOADED GALLERY
  const handleDeleteUploadedImage = (urlToRemove) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa hình ảnh này khỏi thư viện ảnh đã tải lên?")) {
      return;
    }
    setActiveArticle((prev) => ({
      ...prev,
      uploadedImages: (prev.uploadedImages || []).filter((u) => u !== urlToRemove)
    }));
    if (showToast) {
      showToast("🗑️ Đã xóa ảnh khỏi thư viện thành công!");
    }
  };

  // CLEAR ALL IMAGES FROM UPLOADED GALLERY
  const handleClearAllUploadedImages = () => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa TOÀN BỘ ảnh trong thư viện ảnh đã tải lên của sản phẩm này?")) {
      return;
    }
    setActiveArticle((prev) => ({
      ...prev,
      uploadedImages: []
    }));
    if (showToast) {
      showToast("🗑️ Đã làm trống toàn bộ thư viện ảnh!");
    }
  };

  // INSERT LINK MODAL HANDLER
  const confirmInsertLink = () => {
    if (!linkModalData.url.trim()) return;
    const text = linkModalData.text.trim() || linkModalData.url;
    const target = linkModalData.openNewTab ? 'target="_blank" rel="noopener noreferrer"' : "";
    const linkHtml = `<a href="${linkModalData.url}" ${target}>${text}</a>`;
    executeCommand("insertHTML", linkHtml);
    setShowLinkModal(false);
    setLinkModalData({ url: "", text: "", openNewTab: true });
  };

  // INSERT VIDEO MODAL HANDLER
  const confirmInsertVideo = () => {
    if (!videoModalData.url.trim()) return;
    let embedUrl = videoModalData.url.trim();

    // Convert youtube watch URL to embed URL
    if (embedUrl.includes("watch?v=")) {
      const videoId = embedUrl.split("watch?v=")[1].split("&")[0];
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    } else if (embedUrl.includes("youtu.be/")) {
      const videoId = embedUrl.split("youtu.be/")[1].split("?")[0];
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    }

    const videoHtml = `
<div class="editor-video-responsive">
  <iframe src="${embedUrl}" title="Video sản phẩm" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
</div><p></p>`;

    executeCommand("insertHTML", videoHtml);
    setShowVideoModal(false);
    setVideoModalData({ url: "" });
  };

  // INSERT TABLE MODAL HANDLER
  const confirmInsertTable = () => {
    const rows = parseInt(tableModalData.rows, 10) || 3;
    const cols = parseInt(tableModalData.cols, 10) || 2;

    let tableHtml = `<table class="editor-content-table">\n`;
    if (tableModalData.hasHeader) {
      tableHtml += `  <thead>\n    <tr>\n`;
      for (let c = 1; c <= cols; c++) {
        tableHtml += `      <th>Tiêu đề cột ${c}</th>\n`;
      }
      tableHtml += `    </tr>\n  </thead>\n`;
    }
    tableHtml += `  <tbody>\n`;
    for (let r = 1; r <= rows; r++) {
      tableHtml += `    <tr>\n`;
      for (let c = 1; c <= cols; c++) {
        tableHtml += `      <td>Nội dung hàng ${r}, cột ${c}</td>\n`;
      }
      tableHtml += `    </tr>\n`;
    }
    tableHtml += `  </tbody>\n</table>\n<p></p>`;

    executeCommand("insertHTML", tableHtml);
    setShowTableModal(false);
  };

  // SEO FIELD CHANGE
  const handleSeoChange = (field, value) => {
    setActiveArticle((prev) => ({
      ...prev,
      seo: {
        ...(prev.seo || {}),
        [field]: value
      }
    }));
  };

  // ADD SECONDARY KEYWORD
  const handleAddSecondaryKeyword = () => {
    if (!newKeywordInput.trim()) return;
    const trimmed = newKeywordInput.trim();
    const currentKeywords = activeArticle.seo?.secondaryKeywords || [];
    if (!currentKeywords.includes(trimmed)) {
      handleSeoChange("secondaryKeywords", [...currentKeywords, trimmed]);
    }
    setNewKeywordInput("");
  };

  const handleRemoveSecondaryKeyword = (kwToRemove) => {
    const currentKeywords = activeArticle.seo?.secondaryKeywords || [];
    handleSeoChange(
      "secondaryKeywords",
      currentKeywords.filter((kw) => kw !== kwToRemove)
    );
  };

  // LIVE SEO SCORE CALCULATION
  const seoChecklist = () => {
    if (!activeArticle) return { score: 0, items: [] };

    const focusKw = (activeArticle.seo?.focusKeyword || "").toLowerCase().trim();
    const title = (activeArticle.seo?.title || "").toLowerCase();
    const desc = (activeArticle.seo?.description || "").toLowerCase();
    const content = (rawHtmlContent || "").toLowerCase();
    const cleanText = content.replace(/<[^>]*>/g, " ");

    const checks = [
      {
        id: "title_kw",
        label: "Từ khóa chính xuất hiện trong SEO Title",
        passed: focusKw ? title.includes(focusKw) : false
      },
      {
        id: "desc_kw",
        label: "Từ khóa chính xuất hiện trong Meta Description",
        passed: focusKw ? desc.includes(focusKw) : false
      },
      {
        id: "content_kw",
        label: "Từ khóa chính xuất hiện trong nội dung bài viết",
        passed: focusKw ? cleanText.includes(focusKw) : false
      },
      {
        id: "heading_structure",
        label: "Nội dung có chứa các tiêu đề H2, H3 phân cấp",
        passed: content.includes("<h2") || content.includes("<h3")
      },
      {
        id: "image_alt",
        label: "Bài viết có hình ảnh kèm thẻ mô tả ALT",
        passed: content.includes("<img") && content.includes("alt=")
      },
      {
        id: "content_length",
        label: "Độ dài bài viết phong phú (> 300 từ)",
        passed: cleanText.trim().split(/\s+/).filter(Boolean).length >= 250
      },
      {
        id: "slug_friendly",
        label: "Đường dẫn SEO Slug thân thiện không dấu",
        passed: Boolean(activeArticle.seo?.slug && !/[^a-z0-9-]/.test(activeArticle.seo.slug))
      }
    ];

    const passedCount = checks.filter((c) => c.passed).length;
    const score = Math.round((passedCount / checks.length) * 100);

    return { score, items: checks, wordCount: cleanText.trim().split(/\s+/).filter(Boolean).length };
  };

  const seoResults = seoChecklist();

  const getLiveArticleContent = () => {
    if (editorRef.current && !isCodeView) {
      return cleanImgSelectionAttrs(editorRef.current.innerHTML);
    }
    return cleanImgSelectionAttrs(rawHtmlContent);
  };

  const isPlaceholderOnlyContent = (html) => {
    if (!html || typeof html !== "string") return true;
    const hasRichMedia = /<(img|video|iframe|table)\b/i.test(html);
    if (hasRichMedia) return false;
    const plain = html
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!plain) return true;
    if (plain.includes("Nhập nội dung bài viết chi tiết tại đây...")) {
      const stripped = plain
        .replace(/1\.\s*Giới thiệu tổng quan về\s+[^.]*/gi, "")
        .replace(/Nhập nội dung bài viết chi tiết tại đây\.{0,3}/gi, "")
        .trim();
      return stripped.length === 0;
    }
    return false;
  };

  // SAVE OR PUBLISH ARTICLE (unified via Lưu Sản Phẩm)
  const saveArticleForProduct = async (savedProduct = null, silent = true) => {
    setLoading(true);
    setSaveStatus(null);

    const finalContent = getLiveArticleContent();

    if (isPlaceholderOnlyContent(finalContent)) {
      setLoading(false);
      return { success: true, skipped: true };
    }

    const targetCode = (savedProduct?.code || activeArticle?.productCode || selectedProductCode || "").trim();
    const targetId = savedProduct?._id || activeArticle?.productId || "";
    const matchedProd = (dbProducts || []).find(
      (p) => p.code?.toUpperCase() === targetCode.toUpperCase()
    );
    const resolvedTitle =
      savedProduct?.title || matchedProd?.title || activeArticle?.productTitle || targetCode;
    const resolvedCategory =
      savedProduct?.category || matchedProd?.category || activeArticle?.category || "cuacuon";

    const { sanitized: cleanArticle } = sanitizeArticle(
      {
        ...activeArticle,
        productId: targetId,
        productCode: targetCode,
        productTitle: resolvedTitle,
        category: resolvedCategory,
        content: finalContent
      },
      targetCode
    );

    const autoSeo = buildDefaultSeoForProduct(
      resolvedTitle,
      cleanArticle?.productCode,
      finalContent
    );

    const payload = {
      ...cleanArticle,
      productId: targetId,
      productCode: targetCode,
      productTitle: resolvedTitle,
      category: resolvedCategory,
      seo: autoSeo,
      status: "published",
      updatedAt: new Date().toISOString()
    };

    try {
      let syncedToServer = false;
      let savedRecord = payload;
      let message = "Đã lưu bài viết mô tả sản phẩm thành công!";

      if (import.meta.env.VITE_API_URL) {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/product-articles`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const json = await res.json();
        if (res.ok && json.success) {
          syncedToServer = true;
          savedRecord = json.data ? { ...payload, ...json.data } : payload;
          message = json.message || message;
        } else {
          message = json.message || "Chưa lưu được mô tả lên máy chủ backend, đã lưu tạm trên trình duyệt.";
        }
      } else {
        syncedToServer = true;
      }

      const updatedList = articlesList.map((a) =>
        a.productCode.toUpperCase() === savedRecord.productCode.toUpperCase() ? savedRecord : a
      );
      if (!updatedList.some((a) => a.productCode.toUpperCase() === savedRecord.productCode.toUpperCase())) {
        updatedList.push(savedRecord);
      }
      setArticlesList(updatedList);
      localStorage.setItem("boss_admin_product_articles", JSON.stringify(updatedList));

      setActiveArticle(savedRecord);
      setSaveStatus({ success: syncedToServer, message });
      if (!silent && showToast) showToast(syncedToServer ? message : `⚠️ ${message}`);

      return { success: syncedToServer, data: savedRecord, message };
    } catch (err) {
      console.error("Save article error:", err);
      const updatedList = articlesList.map((a) =>
        a.productCode.toUpperCase() === payload.productCode.toUpperCase() ? payload : a
      );
      if (!updatedList.some((a) => a.productCode.toUpperCase() === payload.productCode.toUpperCase())) {
        updatedList.push(payload);
      }
      setArticlesList(updatedList);
      localStorage.setItem("boss_admin_product_articles", JSON.stringify(updatedList));
      setActiveArticle(payload);
      setSaveStatus({
        success: false,
        message: "⚠️ Đã lưu tạm trên trình duyệt, chưa đồng bộ được lên server backend."
      });
      if (!silent && showToast) showToast("⚠️ Đã lưu tạm trên trình duyệt (mất kết nối backend)");
      return { success: false, data: payload, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  useImperativeHandle(ref, () => ({
    getArticleExcerpt: () => {
      const html = getLiveArticleContent();
      if (isPlaceholderOnlyContent(html)) return "";
      return extractArticleFirstParagraph(html);
    },
    saveArticleForProduct: (savedProduct) => saveArticleForProduct(savedProduct, true)
  }));

  // DELETE ARTICLE FROM DATABASE & LOCALSTORAGE
  const handleDeleteArticle = async () => {
    const code = activeArticle?.productCode || selectedProductCode;
    if (!code || code === "NEW") {
      setActiveArticle((prev) => ({ ...prev, content: "" }));
      setRawHtmlContent("");
      if (editorRef.current && !isCodeView) {
        editorRef.current.innerHTML = "";
      }
      return;
    }

    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa toàn bộ bài viết mô tả của sản phẩm ${code}?`
      )
    ) {
      return;
    }

    setLoading(true);
    try {
      if (import.meta.env.VITE_API_URL) {
        await fetch(`${import.meta.env.VITE_API_URL}/api/product-articles/${code}`, {
          method: "DELETE"
        }).catch(() => null);
      }

      const remaining = articlesList.filter(
        (a) => a.productCode?.toUpperCase() !== code.toUpperCase()
      );
      setArticlesList(remaining);
      localStorage.setItem("boss_admin_product_articles", JSON.stringify(remaining));

      const clearedArt = {
        ...activeArticle,
        status: "draft",
        content: "",
        uploadedImages: [],
        updatedAt: new Date().toISOString()
      };
      setActiveArticle(clearedArt);
      setRawHtmlContent("");
      if (editorRef.current && !isCodeView) {
        editorRef.current.innerHTML = "";
      }
      setSaveStatus({ success: true, message: `🗑️ Đã xóa bài viết của sản phẩm ${code}!` });
      if (showToast) showToast(`🗑️ Đã xóa bài viết của sản phẩm ${code}!`);
    } catch (err) {
      console.error("Delete product article error:", err);
      setSaveStatus({ success: false, message: "Không thể xóa bài viết lúc này." });
    } finally {
      setLoading(false);
    }
  };

  if (!activeArticle) {
    return <div className="admin-loading-card">Đang tải trình soạn thảo bài viết sản phẩm...</div>;
  }

  return (
    <div className={`admin-product-article-wrapper ${isFullscreen ? "fullscreen-editor" : ""}`}>
      {/* 1. TOP HEADER & PRODUCT SELECTOR BAR */}
      <div className="article-editor-header-bar">
        <div className="header-left-col">
          {onBackToProducts && (
            <button
              type="button"
              className="btn-back-to-products-tab"
              onClick={onBackToProducts}
              title="Quay lại danh sách sản phẩm"
            >
              <ArrowLeft size={16} /> Danh sách SP
            </button>
          )}

          <div className="current-product-editor-label">
            <FileText size={16} />
            <span>Bài viết mô tả chi tiết:</span>
            <strong className="current-product-chip">
              {selectedProductCode === "NEW"
                ? "✨ Sản phẩm mới"
                : `[${currentProductInfo.code}] - ${currentProductInfo.title}`}
            </strong>
          </div>

          <div className="status-indicator-badge">
            <span className="status-badge published">
              <CheckCircle2 size={13} /> ĐỒNG BỘ KHI LƯU SẢN PHẨM
            </span>
          </div>
        </div>

        {/* Action Buttons Top */}
        <div className="header-right-actions">
          <Link
            to={`/san-pham/${getProductSlug({
              title: activeArticle.productTitle,
              code: activeArticle.productCode
            })}`}
            target="_blank"
            className="btn-header-action outline"
            title="Xem trực tiếp bài viết trên website"
            onClick={() => {
              const currentHtml =
                editorRef.current && !isCodeView
                  ? cleanImgSelectionAttrs(editorRef.current.innerHTML)
                  : cleanImgSelectionAttrs(rawHtmlContent);
              const draftForView = {
                ...activeArticle,
                content: currentHtml,
                updatedAt: new Date().toISOString()
              };
              try {
                const existingLocal = JSON.parse(
                  localStorage.getItem("boss_admin_product_articles") || "[]"
                );
                const merged = Array.isArray(existingLocal) ? [...existingLocal] : [];
                const idx = merged.findIndex(
                  (a) => a.productCode?.toUpperCase() === draftForView.productCode?.toUpperCase()
                );
                if (idx >= 0) {
                  merged[idx] = draftForView;
                } else {
                  merged.push(draftForView);
                }
                localStorage.setItem("boss_admin_product_articles", JSON.stringify(merged));
              } catch (err) {
                console.warn("Could not sync preview to localStorage:", err);
              }
            }}
          >
            <ExternalLink size={15} /> Xem bài viết
          </Link>

          <button
            type="button"
            className="btn-header-action outline"
            onClick={() => setShowPreviewModal(true)}
            title="Xem trước nội dung"
          >
            <Eye size={15} /> Xem trước
          </button>

          <button
            type="button"
            className="btn-header-action danger"
            onClick={handleDeleteArticle}
            disabled={loading}
            title="Xóa bài viết mô tả của sản phẩm này"
          >
            <Trash2 size={15} /> Xóa bài viết
          </button>
        </div>
      </div>

      {saveStatus && (
        <div className={`save-status-toast ${saveStatus.success ? "success" : "error"}`}>
          <CheckCircle2 size={16} />
          <span>{saveStatus.message}</span>
          <button className="close-toast-btn" onClick={() => setSaveStatus(null)}>
            ✕
          </button>
        </div>
      )}

      {/* 2. MICROSOFT WORD STYLE RIBBON TOOLBAR */}
      <div className="word-ribbon-toolbar">
        {/* ROW 1: TEXT STYLES, HEADINGS, FONTS, COLORS */}
        <div className="toolbar-row-group">
          {/* Undo / Redo */}
          <div className="toolbar-btn-group">
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("undo")}
              title="Hoàn tác (Ctrl+Z)"
            >
              <Undo size={15} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("redo")}
              title="Làm lại (Ctrl+Y)"
            >
              <Redo size={15} />
            </button>
          </div>

          <div className="toolbar-divider"></div>

          {/* Heading / Format Dropdown */}
          <div className="toolbar-select-group">
            <select
              onChange={(e) => {
                const val = e.target.value;
                if (val === "p") executeCommand("formatBlock", "<p>");
                else if (val === "h1") executeCommand("formatBlock", "<h1>");
                else if (val === "h2") executeCommand("formatBlock", "<h2>");
                else if (val === "h3") executeCommand("formatBlock", "<h3>");
                else if (val === "h4") executeCommand("formatBlock", "<h4>");
                else if (val === "blockquote") executeCommand("formatBlock", "<blockquote>");
                else if (val === "callout") {
                  executeCommand(
                    "insertHTML",
                    `<div class="editor-callout-box"><h4>💡 Điểm nhấn kỹ thuật:</h4><p>Nhập lưu ý quan trọng tại đây...</p></div><p></p>`
                  );
                }
                e.target.value = "default";
              }}
              defaultValue="default"
              className="toolbar-select"
            >
              <option value="default" disabled>
                Định dạng đoạn văn
              </option>
              <option value="p">Đoạn văn thường (Paragraph)</option>
              <option value="h1">Tiêu đề lớn (H1)</option>
              <option value="h2">Tiêu đề chính (H2)</option>
              <option value="h3">Tiêu đề phụ (H3)</option>
              <option value="h4">Tiêu đề nhỏ (H4)</option>
              <option value="blockquote">Trích dẫn (Quote)</option>
              <option value="callout">Khung chú thích nổi bật (Callout)</option>
            </select>
          </div>

          {/* Font Size Dropdown */}
          <div className="toolbar-select-group">
            <select
              onChange={(e) => {
                executeCommand("fontSize", e.target.value);
                e.target.value = "default";
              }}
              defaultValue="default"
              className="toolbar-select size-select"
            >
              <option value="default" disabled>
                Cỡ chữ
              </option>
              <option value="2">Nhỏ (13px)</option>
              <option value="3">Vừa (15px)</option>
              <option value="4">Lớn (18px)</option>
              <option value="5">Rất lớn (24px)</option>
            </select>
          </div>

          <div className="toolbar-divider"></div>

          {/* Basic Formatting: Bold, Italic, Underline, Strike */}
          <div className="toolbar-btn-group">
            <button
              type="button"
              className="toolbar-btn bold-btn"
              onClick={() => executeCommand("bold")}
              title="In đậm (Ctrl+B)"
            >
              <Bold size={15} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("italic")}
              title="In nghiêng (Ctrl+I)"
            >
              <Italic size={15} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("underline")}
              title="Gạch chân (Ctrl+U)"
            >
              <Underline size={15} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("strikeThrough")}
              title="Gạch ngang chữ"
            >
              <Strikethrough size={15} />
            </button>
          </div>

          <div className="toolbar-divider"></div>

          {/* Color & Highlight */}
          <div className="toolbar-btn-group">
            <label className="toolbar-color-label" title="Màu chữ">
              <Palette size={15} />
              <input
                type="color"
                className="hidden-color-picker"
                onChange={(e) => executeCommand("foreColor", e.target.value)}
              />
            </label>
            <label className="toolbar-color-label highlight" title="Màu nền highlight">
              <Highlighter size={15} />
              <input
                type="color"
                className="hidden-color-picker"
                onChange={(e) => executeCommand("hiliteColor", e.target.value)}
              />
            </label>
          </div>

          <div className="toolbar-divider"></div>

          {/* Clear Formatting */}
          <button
            type="button"
            className="toolbar-btn text-clear"
            onClick={() => executeCommand("removeFormat")}
            title="Xóa định dạng"
          >
            Tx
          </button>
        </div>

        {/* ROW 2: ALIGNMENT, LISTS, MEDIA, TABLE, CODE */}
        <div className="toolbar-row-group">
          {/* Alignment */}
          <div className="toolbar-btn-group">
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("justifyLeft")}
              title="Căn trái"
            >
              <AlignLeft size={15} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("justifyCenter")}
              title="Căn giữa"
            >
              <AlignCenter size={15} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("justifyRight")}
              title="Căn phải"
            >
              <AlignRight size={15} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("justifyFull")}
              title="Căn đều"
            >
              <AlignJustify size={15} />
            </button>
          </div>

          <div className="toolbar-divider"></div>

          {/* Lists & Indent */}
          <div className="toolbar-btn-group">
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("insertUnorderedList")}
              title="Danh sách dấu chấm (Bullet List)"
            >
              <List size={15} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("insertOrderedList")}
              title="Danh sách số (Numbered List)"
            >
              <ListOrdered size={15} />
            </button>
          </div>

          <div className="toolbar-divider"></div>

          {/* Insert Media & Elements */}
          <div className="toolbar-btn-group">
            <button
              type="button"
              className="toolbar-btn media-btn"
              onClick={() => setShowImageModal(true)}
              title="Chèn hình ảnh từ máy tính hoặc URL"
            >
              <Image size={15} />
              <span>Chèn ảnh</span>
            </button>
            <button
              type="button"
              className="toolbar-btn media-btn"
              onClick={() => setShowLinkModal(true)}
              title="Chèn liên kết URL"
            >
              <LinkIcon size={15} />
              <span>Chèn Link</span>
            </button>
            <button
              type="button"
              className="toolbar-btn media-btn"
              onClick={() => setShowVideoModal(true)}
              title="Chèn video YouTube"
            >
              <Video size={15} />
              <span>Chèn Video</span>
            </button>
            <button
              type="button"
              className="toolbar-btn media-btn"
              onClick={() => setShowTableModal(true)}
              title="Chèn bảng biểu (Table)"
            >
              <Table size={15} />
              <span>Tạo bảng</span>
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => executeCommand("insertHorizontalRule")}
              title="Chèn đường kẻ ngang phân cách"
            >
              ―
            </button>
          </div>

          <div className="toolbar-divider"></div>

          {/* Code View & Fullscreen */}
          <div className="toolbar-btn-group ml-auto">
            <button
              type="button"
              className={`toolbar-btn ${isCodeView ? "active-toggle" : ""}`}
              onClick={toggleCodeView}
              title="Chuyển đổi giữa chế độ Soạn thảo trực quan và Mã HTML"
            >
              <Code size={15} />
              <span>{isCodeView ? "Trực quan" : "Mã HTML"}</span>
            </button>

            <button
              type="button"
              className="toolbar-btn"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? "Thu nhỏ" : "Phóng to toàn màn hình"}
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        </div>
      </div>

      {/* 3. MAIN WORD-STYLE CANVAS (VÙNG SOẠN THẢO) */}
      <div className="word-canvas-outer-wrapper">
        {selectedImgEl && imgToolbarPos && !isCodeView && (
          <div
            className="product-img-resizer-toolbar"
            style={{
              top: `${imgToolbarPos.top}px`,
              left: `${Math.max(165, Math.min(window.innerWidth - 165, imgToolbarPos.left))}px`
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="img-toolbar-label">📐 Cỡ ảnh:</span>
            <div className="img-size-buttons">
              {["30%", "50%", "70%", "85%", "100%"].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`size-pill-btn ${selectedImgSize === sz ? "active" : ""}`}
                  onClick={() => handleResizeSelectedImg(sz)}
                >
                  {sz}
                </button>
              ))}
            </div>
            <div className="img-adjust-group">
              <button
                type="button"
                className="img-btn-adjust"
                onClick={() => handleStepSelectedImgSize(-10)}
                title="Thu nhỏ 10%"
              >
                <Minus size={13} />
              </button>
              <span className="img-current-percent">{selectedImgSize}</span>
              <button
                type="button"
                className="img-btn-adjust"
                onClick={() => handleStepSelectedImgSize(10)}
                title="Phóng to 10%"
              >
                <Plus size={13} />
              </button>
            </div>
            <div className="img-align-group">
              <button
                type="button"
                className="img-btn-align"
                onClick={() => handleAlignSelectedImg("left")}
                title="Căn trái"
              >
                <AlignLeft size={13} />
              </button>
              <button
                type="button"
                className="img-btn-align"
                onClick={() => handleAlignSelectedImg("center")}
                title="Căn giữa"
              >
                <AlignCenter size={13} />
              </button>
              <button
                type="button"
                className="img-btn-align"
                onClick={() => handleAlignSelectedImg("right")}
                title="Căn phải"
              >
                <AlignRight size={13} />
              </button>
            </div>
            <button
              type="button"
              className="img-btn-delete"
              onClick={handleDeleteSelectedImg}
              title="Xóa ảnh khỏi bài viết"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}

        <div className="word-document-page-sheet" onClick={handleEditorClick}>
          {isCodeView ? (
            <textarea
              className="raw-html-source-editor"
              value={rawHtmlContent}
              onChange={(e) => {
                setRawHtmlContent(e.target.value);
                setActiveArticle((prev) => ({ ...prev, content: e.target.value }));
              }}
              placeholder="Nhập hoặc chỉnh sửa trực tiếp mã HTML..."
            />
          ) : (
            <div
              ref={editorRef}
              className="wysiwyg-content-editable-area"
              contentEditable
              suppressContentEditableWarning
              onInput={handleEditorChange}
              onPaste={handlePaste}
              placeholder="Bắt đầu viết bài giới thiệu chi tiết cho sản phẩm tại đây..."
            />
          )}
        </div>
      </div>

      {/* Word Count & Stats Bar */}
      <div className="editor-bottom-status-bar">
        <div className="stats-left">
          <span>
            Số từ: <strong>{seoResults.wordCount}</strong> từ
          </span>
          <span className="dot">•</span>
          <span>
            Link SP:{" "}
            <Link
              to={`/san-pham/${getProductSlug({
                title: activeArticle.productTitle,
                code: activeArticle.productCode
              })}`}
              target="_blank"
              style={{ color: "#004d32", fontWeight: 700, textDecoration: "underline" }}
            >
              https://danangdoor.com/san-pham/{getProductSlug({
                title: activeArticle.productTitle,
                code: activeArticle.productCode
              })}
            </Link>
          </span>
          <span className="dot">•</span>
          <span>
            Nội dung được lưu cùng nút <strong>Lưu Sản Phẩm</strong>
          </span>
        </div>
        <div className="stats-right">
          <span>💡 Mẹo: Nhấn Enter để xuống đoạn mới, Shift + Enter để xuống dòng nhẹ.</span>
        </div>
      </div>

      {/* 4. THƯ VIỆN ẢNH ĐÃ UPLOAD CHO SẢN PHẨM NÀY */}
      {activeArticle.uploadedImages && activeArticle.uploadedImages.length > 0 && (
        <div className="uploaded-gallery-shelf">
          <div className="shelf-header">
            <h4>
              <Image size={15} /> Thư viện hình ảnh đã tải lên ({activeArticle.uploadedImages.length}):
            </h4>
            <div className="shelf-actions-group">
              <span className="shelf-hint">Bấm "+ Chèn" để đưa ảnh vào bài viết</span>
              <button
                type="button"
                className="btn-clear-shelf-all"
                onClick={handleClearAllUploadedImages}
                title="Xóa tất cả ảnh khỏi thư viện của sản phẩm này"
              >
                <Trash2 size={12} /> Xóa tất cả ({activeArticle.uploadedImages.length})
              </button>
            </div>
          </div>
          <div className="shelf-thumbnails-row">
            {activeArticle.uploadedImages.map((imgUrl, uIdx) => (
              <div key={uIdx} className="shelf-item-card">
                <img src={imgUrl} alt={`Ảnh ${uIdx + 1}`} />
                <button
                  type="button"
                  className="btn-shelf-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteUploadedImage(imgUrl);
                  }}
                  title="Xóa ảnh này khỏi thư viện"
                >
                  <Trash2 size={12} />
                </button>
                <button
                  type="button"
                  className="btn-quick-insert"
                  onClick={() => {
                    executeCommand(
                      "insertHTML",
                      `<figure class="editor-image-figure align-center" style="width: 85%; max-width: 100%;"><img src="${imgUrl}" alt="${activeArticle.productTitle}" /><figcaption>Hình ảnh chi tiết ${activeArticle.productTitle}</figcaption></figure><p></p>`
                    );
                    if (showToast) showToast("Đã chèn ảnh vào bài viết!");
                  }}
                  title="Chèn ảnh này vào bài"
                >
                  <Plus size={13} /> Chèn
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SEO mặc định tự động lấy theo tên sản phẩm và link trang chi tiết sản phẩm khi lưu */}

      {/* ========================================================= */}
      {/* MODAL 1: CHÈN HÌNH ẢNH */}
      {/* ========================================================= */}
      {showImageModal && (
        <div className="editor-modal-backdrop" onClick={() => setShowImageModal(false)}>
          <div className="editor-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <h4>
                <Image size={18} /> Chèn hình ảnh vào bài viết
              </h4>
              <button className="btn-close-modal" onClick={() => setShowImageModal(false)}>
                ✕
              </button>
            </div>

            <div className="modal-tab-content">
              {/* Option 1: Upload from computer */}
              <div className="modal-field-box">
                <label>1. Tải ảnh từ máy tính lên máy chủ:</label>
                <div className="file-upload-drag-box">
                  <Upload size={24} className="upload-icon" />
                  <p>Chọn ảnh từ máy tính (hỗ trợ .jpg, .jpeg, .png, .webp):</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadLocalImage}
                    disabled={isUploadingImage}
                  />
                  {isUploadingImage && <span className="uploading-text">Đang tải ảnh lên...</span>}
                </div>
              </div>

              {/* Option 2: Image URL */}
              <div className="modal-field-box">
                <label>2. Hoặc dán đường dẫn hình ảnh (URL):</label>
                <input
                  type="text"
                  value={imageModalData.url}
                  onChange={(e) => setImageModalData({ ...imageModalData, url: e.target.value })}
                  placeholder="https://... hoặc /uploads/..."
                  className="modal-text-input"
                />
              </div>

              {/* Preview image */}
              {imageModalData.url && (
                <div className="modal-preview-wrapper">
                  <div className="modal-image-preview-frame">
                    <img src={imageModalData.url} alt="Xem trước ảnh" />
                  </div>
                  <button
                    type="button"
                    className="btn-clear-modal-img"
                    onClick={() => setImageModalData((prev) => ({ ...prev, url: "" }))}
                    title="Hủy chọn hoặc xóa ảnh này"
                  >
                    <Trash2 size={13} /> Xóa ảnh đang chọn
                  </button>
                </div>
              )}

              {/* Image ALT */}
              <div className="modal-field-box">
                <label>Thẻ mô tả hình ảnh (ALT text - Tối ưu SEO):</label>
                <input
                  type="text"
                  value={imageModalData.alt}
                  onChange={(e) => setImageModalData({ ...imageModalData, alt: e.target.value })}
                  placeholder="Mô tả nội dung bức ảnh..."
                  className="modal-text-input"
                />
              </div>

              {/* Caption */}
              <div className="modal-field-box">
                <label>Chú thích hiển thị dưới ảnh (Caption):</label>
                <input
                  type="text"
                  value={imageModalData.caption}
                  onChange={(e) => setImageModalData({ ...imageModalData, caption: e.target.value })}
                  placeholder="Ví dụ: Hình 1: Bộ cửa kéo SR1 hoàn thiện thực tế"
                  className="modal-text-input"
                />
              </div>

              {/* Alignment & Width */}
              <div className="modal-row-grid">
                <div className="modal-field-box">
                  <label>Căn lề ảnh:</label>
                  <select
                    value={imageModalData.align}
                    onChange={(e) => setImageModalData({ ...imageModalData, align: e.target.value })}
                    className="modal-text-input"
                  >
                    <option value="align-center">Căn giữa bài viết</option>
                    <option value="align-left">Căn trái (chữ bao quanh phải)</option>
                    <option value="align-right">Căn phải (chữ bao quanh trái)</option>
                  </select>
                </div>
                <div className="modal-field-box">
                  <label>Kích thước độ rộng:</label>
                  <select
                    value={imageModalData.width}
                    onChange={(e) => setImageModalData({ ...imageModalData, width: e.target.value })}
                    className="modal-text-input"
                  >
                    <option value="100%">Toàn chiều rộng (100%)</option>
                    <option value="85%">Chuẩn đẹp (85%)</option>
                    <option value="65%">Vừa phải (65%)</option>
                    <option value="50%">Nhỏ gọn (50%)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="modal-bottom-actions">
              <button type="button" className="btn-modal-cancel" onClick={() => setShowImageModal(false)}>
                Hủy bỏ
              </button>
              <button type="button" className="btn-modal-confirm" onClick={confirmInsertImage}>
                Chèn hình ảnh vào bài
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: CHÈN LIÊN KẾT */}
      {/* ========================================================= */}
      {showLinkModal && (
        <div className="editor-modal-backdrop" onClick={() => setShowLinkModal(false)}>
          <div className="editor-modal-box sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <h4>
                <LinkIcon size={18} /> Chèn liên kết (Hyperlink)
              </h4>
              <button className="btn-close-modal" onClick={() => setShowLinkModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-tab-content">
              <div className="modal-field-box">
                <label>Đường dẫn liên kết (URL):</label>
                <input
                  type="text"
                  value={linkModalData.url}
                  onChange={(e) => setLinkModalData({ ...linkModalData, url: e.target.value })}
                  placeholder="https://... hoặc /bang-gia"
                  className="modal-text-input"
                />
              </div>
              <div className="modal-field-box">
                <label>Văn bản hiển thị:</label>
                <input
                  type="text"
                  value={linkModalData.text}
                  onChange={(e) => setLinkModalData({ ...linkModalData, text: e.target.value })}
                  placeholder="Ví dụ: Bấm vào đây để xem bảng giá"
                  className="modal-text-input"
                />
              </div>
              <div className="modal-checkbox-row">
                <input
                  type="checkbox"
                  id="linkOpenTab"
                  checked={linkModalData.openNewTab}
                  onChange={(e) => setLinkModalData({ ...linkModalData, openNewTab: e.target.checked })}
                />
                <label htmlFor="linkOpenTab">Mở trong tab mới (target="_blank")</label>
              </div>
            </div>
            <div className="modal-bottom-actions">
              <button type="button" className="btn-modal-cancel" onClick={() => setShowLinkModal(false)}>
                Hủy bỏ
              </button>
              <button type="button" className="btn-modal-confirm" onClick={confirmInsertLink}>
                Chèn liên kết
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: CHÈN VIDEO */}
      {/* ========================================================= */}
      {showVideoModal && (
        <div className="editor-modal-backdrop" onClick={() => setShowVideoModal(false)}>
          <div className="editor-modal-box sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <h4>
                <Video size={18} /> Chèn video YouTube
              </h4>
              <button className="btn-close-modal" onClick={() => setShowVideoModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-tab-content">
              <div className="modal-field-box">
                <label>Đường dẫn video YouTube:</label>
                <input
                  type="text"
                  value={videoModalData.url}
                  onChange={(e) => setVideoModalData({ ...videoModalData, url: e.target.value })}
                  placeholder="Ví dụ: https://www.youtube.com/watch?v=..."
                  className="modal-text-input"
                />
              </div>
            </div>
            <div className="modal-bottom-actions">
              <button type="button" className="btn-modal-cancel" onClick={() => setShowVideoModal(false)}>
                Hủy bỏ
              </button>
              <button type="button" className="btn-modal-confirm" onClick={confirmInsertVideo}>
                Chèn video
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: TẠO BẢNG BIỂU */}
      {/* ========================================================= */}
      {showTableModal && (
        <div className="editor-modal-backdrop" onClick={() => setShowTableModal(false)}>
          <div className="editor-modal-box sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <h4>
                <Table size={18} /> Tạo bảng biểu nội dung
              </h4>
              <button className="btn-close-modal" onClick={() => setShowTableModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-tab-content">
              <div className="modal-row-grid">
                <div className="modal-field-box">
                  <label>Số hàng (Rows):</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={tableModalData.rows}
                    onChange={(e) => setTableModalData({ ...tableModalData, rows: e.target.value })}
                    className="modal-text-input"
                  />
                </div>
                <div className="modal-field-box">
                  <label>Số cột (Columns):</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={tableModalData.cols}
                    onChange={(e) => setTableModalData({ ...tableModalData, cols: e.target.value })}
                    className="modal-text-input"
                  />
                </div>
              </div>
              <div className="modal-checkbox-row">
                <input
                  type="checkbox"
                  id="tableHeaderCheck"
                  checked={tableModalData.hasHeader}
                  onChange={(e) => setTableModalData({ ...tableModalData, hasHeader: e.target.checked })}
                />
                <label htmlFor="tableHeaderCheck">Có hàng tiêu đề nổi bật (Header row)</label>
              </div>
            </div>
            <div className="modal-bottom-actions">
              <button type="button" className="btn-modal-cancel" onClick={() => setShowTableModal(false)}>
                Hủy bỏ
              </button>
              <button type="button" className="btn-modal-confirm" onClick={confirmInsertTable}>
                Tạo bảng ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 5: XEM TRƯỚC (PREVIEW MODAL) */}
      {/* ========================================================= */}
      {showPreviewModal && (
        <div className="editor-modal-backdrop" onClick={() => setShowPreviewModal(false)}>
          <div className="editor-preview-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <h4>
                <Eye size={18} /> Xem trước bài viết: {activeArticle.productTitle}
              </h4>
              <button className="btn-close-modal" onClick={() => setShowPreviewModal(false)}>
                ✕
              </button>
            </div>
            <div className="preview-rendered-body">
              <div
                className="product-article-rendered-stream"
                dangerouslySetInnerHTML={{ __html: rawHtmlContent }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default AdminProductArticleEditor;

