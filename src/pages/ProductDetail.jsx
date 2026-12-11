import React, { useEffect, useState, useMemo, useRef } from "react";
import { useLocation, useNavigate, Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  PhoneCall,
  ShieldCheck,
  CheckCircle2,
  Star,
  HeadphonesIcon,
  Tag,
  Clock,
  ChevronDown,
  Send,
  X,
  MessageCircle,
  Sparkles,
  ShoppingBag,
  HelpCircle,
  Compass
} from "lucide-react";
import { getProductExtendedDetails } from "../data/productDetailsData";
import { DEFAULT_PRICE_QUOTES } from "../data/defaultPriceQuotes";
import { getProductSlug, slugify } from "../utils/slug.js";
import { formatProductPrice } from "../utils/priceFormatter";
import { useAuth } from "../context/AuthContext";
import "./ProductDetail.css";

export default function ProductDetail() {
  const { currentUser } = useAuth();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Product base state
  const [product, setProduct] = useState(location.state?.product || null);
  const [allProducts, setAllProducts] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [openFaqIndex, setOpenFaqIndex] = useState(0); // Accordion state for FAQ

  // Product Article State (WYSIWYG Word-like content)
  const [productArticle, setProductArticle] = useState(null);

  // Quote Request Modal State
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [quoteFormData, setQuoteFormData] = useState({
    fullName: currentUser?.fullName || "",
    phone: currentUser?.phone || "",
    dimensions: "",
    address: "",
    note: ""
  });
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);

  // Auto pre-fill if user logs in or is already authenticated
  useEffect(() => {
    if (currentUser) {
      setQuoteFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || currentUser.fullName || "",
        phone: prev.phone || currentUser.phone || ""
      }));
    }
  }, [currentUser]);

  // Dọn dẹp id nếu bị dính chuỗi lặp lỗi (ví dụ: san-pham-san-pham-...)
  const cleanId = useMemo(() => {
    if (!id) return "";
    return id.replace(/^(san-pham-)+/gi, "");
  }, [id]);

  // Nếu URL bị dính chuỗi lặp thừa, chuyển hướng ngay về cleanId chuẩn
  useEffect(() => {
    if (id && cleanId && id !== cleanId) {
      navigate(`/san-pham/${cleanId}`, { replace: true, state: location.state });
    }
  }, [id, cleanId, navigate, location.state]);

  // Reset and update product on route change or when navigation state changes
  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedImageIndex(0);
    setQuoteSubmitted(false);

    if (location.state?.product) {
      setProduct(location.state.product);
      return;
    }

    const targetId = cleanId || id;
    if (!targetId) return;

    // 1. Tìm trong allProducts nếu đã có
    if (allProducts.length > 0) {
      const match = allProducts.find(
        (p) =>
          String(p.id) === String(targetId) ||
          p.code?.toLowerCase() === targetId.toLowerCase() ||
          getProductSlug(p) === targetId
      );
      if (match) {
        setProduct(match);
        return;
      }
    }

    // 2. Tìm kiếm trong danh sách bảng báo giá (Admin / LocalStorage / Default)
    try {
      const local = localStorage.getItem("boss_admin_price_quotes");
      const quotesList = local ? JSON.parse(local) : DEFAULT_PRICE_QUOTES;
      if (Array.isArray(quotesList)) {
        for (const q of quotesList) {
          const rows = q.rows || q.items || [];
          for (const r of rows) {
            const rCode = (r.code || "").trim().toLowerCase();
            const rName = (r.name || r.title || "").trim();
            const rSlug = getProductSlug({ slug: r.slug, title: rName, code: r.code });
            if (
              (rCode && rCode === targetId.toLowerCase()) ||
              (rSlug && rSlug === targetId.toLowerCase()) ||
              (rName && slugify(rName) === targetId.toLowerCase())
            ) {
              const img = r.image || r.imageUrl || (r.rawGridCells && (r.rawGridCells.image || r.rawGridCells.imageUrl)) || q.image || "";
              setProduct({
                id: r.code || rSlug || targetId,
                code: r.code || targetId,
                title: rName || `Sản phẩm ${r.code || targetId}`,
                category: q.category || "cuacuon",
                price: r.priceOver8 || r.price6to8 || r.price4to6 || r.price || "Liên hệ",
                image: img,
                images: img ? [img] : [],
                gallery: img ? [img] : [],
                description: r.description || rName,
                quickSpecs: [
                  { label: "Mã sản phẩm", value: r.code || targetId.toUpperCase() },
                  { label: "Tên dòng sản phẩm", value: rName },
                  { label: "Màu sắc", value: r.colors || r.color || "Ghi sáng, Vàng kem, Cà phê" },
                  { label: "Đơn vị tính", value: r.unit || "m²" },
                  { label: "Bảo hành", value: "5 - 10 năm chính hãng Boss Đà Nẵng" }
                ]
              });
              return;
            }
          }
        }
      }
    } catch (e) {
      console.warn("Could not find product in price quotes:", e);
    }
  }, [id, cleanId, location.key, location.state, allProducts]);

  // Load product from API (always refresh latest from backend without stale browser cache)
  useEffect(() => {
    if (import.meta.env.VITE_API_URL) {
      const targetId = cleanId || id;
      // 1. Fetch current product directly
      if (targetId) {
        fetch(`${import.meta.env.VITE_API_URL}/api/products/${targetId}`, { cache: "no-store" })
          .then((res) => res.json())
          .then((data) => {
            if (data.success && data.data) {
              setProduct(data.data);
            }
          })
          .catch((err) => console.log("Detail fetch error:", err));
      }

      // 2. Fetch all products for related products section & slug fallback
      fetch(`${import.meta.env.VITE_API_URL}/api/products`, { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data) {
            setAllProducts(data.data);
            if (targetId) {
              const match = data.data.find(
                (p) =>
                  String(p.id) === String(targetId) ||
                  p.code?.toLowerCase() === targetId.toLowerCase() ||
                  getProductSlug(p) === targetId
              );
              if (match) setProduct(match);
            }
          }
        })
        .catch((err) => console.log("All products fetch error:", err));
    }
  }, [id, cleanId]);

  // Combine product with extended technical and commercial details
  const extendedDetails = useMemo(() => {
    const targetId = cleanId || id;
    const initialProduct = product || {
      id: targetId,
      code: targetId,
      slug: targetId,
      title: targetId ? targetId.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()) : "Sản phẩm BossDoor"
    };
    return getProductExtendedDetails(initialProduct);
  }, [product, id, cleanId]);

  // Tự động đồng bộ hoá URL trên thanh địa chỉ sang dạng Slug không dấu chuẩn SEO (chỉ khi là id số/mã ngắn và product đã có)
  useEffect(() => {
    if (!product) return; // Tuyệt đối KHÔNG redirect nếu chưa có product thật

    const canonicalSlug = getProductSlug(product);
    if (!canonicalSlug) return;

    // Ngăn chặn vòng lặp và lỗi đệ quy chuỗi "san-pham"
    if (canonicalSlug.includes("san-pham-san-pham")) return;

    const targetId = cleanId || id;
    if (targetId === canonicalSlug) return;

    // Chỉ redirect nếu URL hiện tại là ID số thuần túy hoặc mã ngắn (dưới 8 ký tự, không chứa gạch ngang)
    const isShortCodeOrId = /^[0-9]+$/.test(targetId) || (targetId && targetId.length <= 8 && !targetId.includes("-"));
    if (isShortCodeOrId && canonicalSlug !== targetId) {
      navigate(`/san-pham/${canonicalSlug}`, { replace: true, state: location.state });
    }
  }, [id, cleanId, product, navigate, location.state]);

  // Load product article from API, localStorage, or fallback
  useEffect(() => {
    const code = extendedDetails?.code;
    if (!code) return;

    let isMounted = true;

    const fetchArticle = async () => {
      let foundArticle = null;

      // 1. Fetch from Backend API
      if (import.meta.env.VITE_API_URL) {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/api/product-articles/${code}`, {
            cache: "no-store"
          });
          const json = await res.json();
          if (json.success && json.data) {
            foundArticle = json.data;
          }
        } catch (e) {
          console.log("Could not load product article from API:", e.message);
        }
      }

      // 2. Fallback / newer check from localStorage
      const local = localStorage.getItem("boss_admin_product_articles");
      if (local) {
        try {
          const list = JSON.parse(local);
          const localMatch = list.find(
            (a) => a.productCode?.toUpperCase() === code.toUpperCase()
          );
          if (localMatch) {
            if (!foundArticle) {
              foundArticle = localMatch;
            } else {
              const apiTime = foundArticle.updatedAt ? new Date(foundArticle.updatedAt).getTime() : 0;
              const localTime = localMatch.updatedAt ? new Date(localMatch.updatedAt).getTime() : 0;
              if (localTime > apiTime) {
                foundArticle = localMatch;
              }
            }
          }
        } catch (e) {
          console.error(e);
        }
      }

      if (isMounted) {
        setProductArticle(foundArticle);
      }
    };

    fetchArticle();

    return () => {
      isMounted = false;
    };
  }, [extendedDetails?.code]);

  // Dynamic SEO meta updates
  useEffect(() => {
    if (extendedDetails) {
      const seoTitle = productArticle?.seo?.title || `${extendedDetails.title} | Báo Giá & Thông Số Kỹ Thuật Chuẩn Boss Đà Nẵng`;
      const seoDesc = productArticle?.seo?.description || `${extendedDetails.title} (Mã: ${extendedDetails.code}). Giá: ${extendedDetails.price || "Liên hệ báo giá"}. Phân phối chính hãng Boss Đà Nẵng, bảo hành dài hạn, khảo sát tận nơi miễn phí.`;

      document.title = seoTitle;
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement("meta");
        metaDesc.name = "description";
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = seoDesc;
    }
  }, [extendedDetails, productArticle]);

  // Related products (same category prioritized, excluding current product)
  const relatedProducts = useMemo(() => {
    const currentCode = extendedDetails?.code;
    const currentCat = extendedDetails?.category;
    const pool = allProducts.length > 0 ? allProducts : [
      {
        id: 101,
        code: "CK-SR1",
        category: "cuakeo",
        title: "Cửa kéo công nghệ Đức SR1",
        image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80",
        price: "1.120.000đ/m²"
      },
      {
        id: 102,
        code: "CK-SR2",
        category: "cuakeo",
        title: "Cửa kéo công nghệ Đức SR2",
        image: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=600&q=80",
        price: "1.030.000đ/m²"
      },
      {
        id: 1,
        code: "BEC.5810",
        category: "cuacuon",
        title: "Cửa cuốn Bossdoor ECO BEC.5810",
        image: "https://bossdoordanang.com.vn/wp-content/uploads/2024/11/cua-cuon-bossdoor-eco-bec-5810-bossdoordanang.jpg",
        price: "1.500.000đ/m²"
      },
      {
        id: 3,
        code: "DL-75",
        category: "cuacuon",
        title: "Cửa cuốn Đài Loan giá rẻ DL-75",
        image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=600&q=80",
        price: "420.000đ/m²"
      }
    ];

    const filtered = pool.filter((p) => p.code !== currentCode);
    const sameCat = filtered.filter((p) => p.category === currentCat);
    const otherCat = filtered.filter((p) => p.category !== currentCat);
    const combined = [...sameCat, ...otherCat];
    return combined.slice(0, 10);
  }, [allProducts, extendedDetails]);

  // Seamless infinite marquee loop items (minimum 16 cards total, 2 identical halves)
  const marqueeRelatedItems = useMemo(() => {
    if (!relatedProducts || relatedProducts.length === 0) return [];
    let base = [...relatedProducts];
    while (base.length < 8) {
      base = [...base, ...relatedProducts];
    }
    // Duplicate exactly once for 50% / 50% seamless loop
    return [...base, ...base];
  }, [relatedProducts]);

  // Marquee pause state on touch/hover
  const [isRelMarqueePaused, setIsRelMarqueePaused] = useState(false);
  const marqueeTimerRef = useRef(null);

  const handleMarqueeTouchStart = () => {
    setIsRelMarqueePaused(true);
    if (marqueeTimerRef.current) clearTimeout(marqueeTimerRef.current);
  };

  const handleMarqueeTouchEnd = () => {
    if (marqueeTimerRef.current) clearTimeout(marqueeTimerRef.current);
    marqueeTimerRef.current = setTimeout(() => {
      setIsRelMarqueePaused(false);
    }, 2000);
  };

  const renderRelatedCard = (relProd, keyPrefix = "") => {
    const slug = getProductSlug(relProd);
    const detailUrl = `/san-pham/${slug}`;

    const handleSelectProduct = () => {
      window.scrollTo(0, 0);
      setProduct(relProd);
      setSelectedImageIndex(0);
    };

    return (
      <div key={`${keyPrefix}-${relProd.code || relProd.id}`} className="related-product-card">
        <Link
          to={detailUrl}
          state={{ product: relProd }}
          className="rel-card-image"
          onClick={handleSelectProduct}
        >
          <img src={relProd.image} alt={relProd.title} loading="lazy" />
          <span className="rel-code-pill">MÃ: {relProd.code}</span>
        </Link>
        <div className="rel-card-body">
          <h3 className="rel-title">
            <Link
              to={detailUrl}
              state={{ product: relProd }}
              onClick={handleSelectProduct}
            >
              {relProd.title}
            </Link>
          </h3>
          <div className="rel-price-row">
            <span className="rel-price-num">
              {formatProductPrice(relProd.price, relProd.category)}
            </span>
          </div>
          <div className="rel-action-buttons">
            <Link
              to={detailUrl}
              state={{ product: relProd }}
              className="btn-rel-view-detail"
              onClick={handleSelectProduct}
            >
              Xem chi tiết
            </Link>
            <button
              type="button"
              className="btn-rel-pricing"
              onClick={() => {
                const { icon, ...serializableProduct } = relProd;
                navigate(`/bang-gia/${relProd.code || relProd.id}`, {
                  state: { product: serializableProduct }
                });
              }}
              title="Xem bảng giá sản phẩm này"
            >
              <Tag size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const handleQuoteSubmit = (e) => {
    e.preventDefault();
    if (!quoteFormData.phone.trim()) {
      alert("Vui lòng nhập số điện thoại để chuyên viên gọi tư vấn.");
      return;
    }
    setQuoteSubmitted(true);
    setTimeout(() => {
      setIsQuoteModalOpen(false);
      setQuoteSubmitted(false);
      setQuoteFormData({
        fullName: currentUser?.fullName || "",
        phone: currentUser?.phone || "",
        dimensions: "",
        address: "",
        note: ""
      });
    }, 2500);
  };

  const getCategoryName = (cat) => {
    switch (cat) {
      case "cuakeo":
        return "Cửa Kéo";
      case "cuacuon":
        return "Cửa Cuốn";
      case "phukien":
        return "Phụ Kiện Cửa";
      case "cuatudong":
        return "Cổng & Cửa Tự Động";
      default:
        return "Sản Phẩm";
    }
  };

  // Chuyển tiêu đề sang dạng chữ thường thanh lịch cho mobile (giữ nguyên desktop)
  const toNormalCase = (str) => {
    if (!str) return "";
    const trimmed = str.trim();
    const knownMap = {
      "CỬA CUỐN KHE THOÁNG ĐỨC BOSSDOOR BD-900": "Cửa cuốn khe thoáng Đức BossDoor BD-900",
      "CỬA CUỐN KHE THOÁNG ĐỨC BOSSDOOR": "Cửa cuốn khe thoáng Đức BossDoor",
      "CỬA CUỐN ĐÀI LOAN GIÁ RẺ DL-75": "Cửa cuốn Đài Loan giá rẻ DL-75",
      "CỬA CUỐN BOSSDOOR ECO BEC.5810": "Cửa cuốn Bossdoor ECO BEC.5810"
    };
    if (knownMap[trimmed]) return knownMap[trimmed];

    if (trimmed === trimmed.toUpperCase()) {
      const words = trimmed.toLowerCase().split(/\s+/);
      return words
        .map((w, idx) => {
          if (/^[a-z]+-?\d+/i.test(w) || /^(vip|eco|ups|co|cq)$/i.test(w)) {
            return w.toUpperCase();
          }
          if (w === "đức") return "Đức";
          if (w === "bossdoor") return "BossDoor";
          if (w === "boss") return "Boss";
          if (w === "đài" || w === "loan") return w.charAt(0).toUpperCase() + w.slice(1);
          return idx === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w;
        })
        .join(" ");
    }
    return str;
  };

  // Tách tiêu đề thành 2 dòng chuẩn chỉnh như ảnh:
  // Dòng 1: Cửa cuốn khe thoáng Đức
  // Dòng 2: BossDoor (bên trái) + [MÃ SP: BD-900] (bên phải)
  const parseTitleForDisplay = (rawTitle, code) => {
    const normal = toNormalCase(rawTitle);
    if (!normal) return { main: "", sub: "" };

    // Bỏ mã sản phẩm ở đuôi tiêu đề nếu đã có (để tránh lặp lại vì đã có thẻ Mã SP riêng)
    let clean = normal;
    if (code) {
      const codeRegex = new RegExp(`\\s*${code}\\s*$`, "i");
      clean = clean.replace(codeRegex, "").trim();
    }

    // Tách theo các thương hiệu / dòng sản phẩm ở cuối (như BossDoor, LUXURY, ECO, VIP)
    const match = clean.match(/^(.*?)\s+(BossDoor|Bossdoor|LUXURY|ECO|VIP|CHLB Đức)$/i);
    if (match) {
      return {
        main: match[1].trim(),
        sub: match[2].trim()
      };
    }

    // Nếu tiêu đề dài có từ 4 từ trở lên, tách từ cuối cùng xuống dòng 2
    const words = clean.split(" ");
    if (words.length >= 4) {
      return {
        main: words.slice(0, -1).join(" "),
        sub: words.slice(-1).join(" ")
      };
    }

    return { main: clean, sub: "" };
  };

  // Dynamic article content from Admin/DB only (no static sample articles)
  const defaultArticleContent = useMemo(() => {
    let content = productArticle?.content;
    if (content && content.trim()) {
      if (extendedDetails?.image) {
        content = content.replace(
          /https:\/\/images\.unsplash\.com\/photo-1558008258-3256797b43f3[^\s"']*/g,
          extendedDetails.image
        );
      }
      return content;
    }

    const dbDesc = product?.description || "";
    if (dbDesc.trim()) {
      return `<p>${dbDesc}</p>`;
    }

    return "";
  }, [productArticle, extendedDetails, product?.description]);

  if (!extendedDetails) {
    return (
      <div className="product-not-found">
        <div className="container text-center py-20">
          <h2>Không tìm thấy sản phẩm</h2>
          <p>Sản phẩm này có thể đã bị xóa hoặc đường dẫn không hợp lệ.</p>
          <button className="btn-back" onClick={() => navigate("/san-pham")}>
            <ArrowLeft size={16} /> QUAY LẠI DANH MỤC
          </button>
        </div>
      </div>
    );
  }

  const activeImage =
    extendedDetails.gallery && extendedDetails.gallery[selectedImageIndex]
      ? extendedDetails.gallery[selectedImageIndex]
      : extendedDetails.image;

  return (
    <div className="ecommerce-product-detail-page">
      {/* 1. BREADCRUMB NAVIGATION */}
      <nav className="detail-breadcrumb-bar">
        <div className="container">
          <Link to="/" className="crumb-link">Trang chủ</Link>
          <span className="crumb-sep">/</span>
          <Link to="/san-pham" className="crumb-link">Sản phẩm</Link>
          <span className="crumb-sep">/</span>
          <Link
            to={`/san-pham?cat=${extendedDetails.category}`}
            className="crumb-link"
          >
            {getCategoryName(extendedDetails.category)}
          </Link>
          <span className="crumb-sep">/</span>
          <span className="crumb-active">
            {toNormalCase(extendedDetails.title)}
          </span>
        </div>
      </nav>

      <main className="container detail-content-container">
        {/* ========================================================= */}
        {/* 1. KHU VỰC THÔNG TIN TỔNG QUAN SẢN PHẨM (HERO OVERVIEW) */}
        {/* ========================================================= */}
        <section className="product-overview-hero-card">
          {/* CỘT TRÁI: HÌNH ẢNH SẢN PHẨM & GALLERY THUMBNAILS */}
          <div className="hero-gallery-column">
            {/* Ảnh chính lớn sắc nét */}
            <div className="hero-main-image-frame">
              <img
                key={activeImage}
                src={activeImage}
                alt={extendedDetails.title}
                className="main-view-image"
                loading="eager"
              />
              {extendedDetails.badge && !/hot/i.test(extendedDetails.badge) && (
                <span className="badge-tag-floating hot-tag">
                  {extendedDetails.badge}
                </span>
              )}
              <span className="badge-tag-floating warranty-tag">
                <ShieldCheck size={13} /> BẢO HÀNH 10 NĂM
              </span>
            </div>

            {/* Thư viện ảnh nhỏ chuyển đổi mượt mà */}
            {extendedDetails.gallery && extendedDetails.gallery.length > 1 && (
              <div className="gallery-thumbnail-strip">
                {extendedDetails.gallery.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`thumb-btn-card ${selectedImageIndex === idx ? "active" : ""}`}
                    onClick={() => setSelectedImageIndex(idx)}
                  >
                    <img src={imgUrl} alt={`${extendedDetails.title} góc ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* CỘT PHẢI: THÔNG TIN TỔNG QUAN, BẢNG TÓM TẮT & CÁC NÚT HÀNH ĐỘNG */}
          <div className="hero-summary-column">
            {/* Tiêu đề sản phẩm */}
            <div className="product-title-header-wrapper">
              <h1 className="product-main-h1">
                <span className="product-title-line-main">
                  {toNormalCase(extendedDetails.title)}
                </span>
              </h1>
            </div>

            {/* Hộp giá bán nổi bật */}
            <div className="product-pricing-box">
              <div className="price-label">Giá niêm yết tại xưởng:</div>
              <div className="price-amount-highlight">
                {formatProductPrice(extendedDetails.price, extendedDetails.category)}
              </div>
              <div className="price-promise-note">
                ⚡ Giá xuất xưởng - Khảo sát đo đạc thực tế <strong>0 đồng</strong> tại chân công trình
              </div>
            </div>

            {/* BẢNG TÓM TẮT THÔNG SỐ NHANH */}
            <div className="quick-specs-summary-card">
              <div className="quick-specs-title">
                <Compass size={15} /> THÔNG SỐ CƠ BẢN NHANH
              </div>
              <table className="quick-specs-table">
                <tbody>
                  {(extendedDetails.quickSpecs || []).map((spec, sIdx) => (
                    <tr key={sIdx}>
                      <td className="spec-label-col">{spec.label}</td>
                      <td className="spec-value-col">{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* CAM KẾT CHÍNH HÃNG 4 ĐIỂM */}
            <div className="quick-guarantee-grid">
              <div className="qg-item qg-item-shield">
                <div className="qg-icon-badge badge-green">
                  <ShieldCheck size={18} className="qg-icon" />
                </div>
                <span className="qg-text qg-desktop-text">Chính hãng 100% C/O, C/Q</span>
                <span className="qg-text qg-mobile-text">Chính hãng 100%</span>
              </div>
              <div className="qg-item qg-item-speed">
                <div className="qg-icon-badge badge-amber">
                  <Clock size={18} className="qg-icon" />
                </div>
                <span className="qg-text qg-desktop-text">Lắp đặt nhanh trong 24h</span>
                <span className="qg-text qg-mobile-text">Lắp đặt nhanh 24h</span>
              </div>
              <div className="qg-item qg-item-warranty">
                <div className="qg-icon-badge badge-blue">
                  <CheckCircle2 size={18} className="qg-icon" />
                </div>
                <span className="qg-text qg-desktop-text">Bảo hành tận nơi 5 - 10 năm</span>
                <span className="qg-text qg-mobile-text">Bảo hành 5 - 10 năm</span>
              </div>
              <div className="qg-item qg-item-support">
                <div className="qg-icon-badge badge-purple">
                  <HeadphonesIcon size={18} className="qg-icon" />
                </div>
                <span className="qg-text qg-desktop-text">Tư vấn đo đạc miễn phí</span>
                <span className="qg-text qg-mobile-text">Tư vấn miễn phí</span>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 2. BÀI VIẾT GIỚI THIỆU CHI TIẾT SẢN PHẨM (LIÊN TỤC, KHÔNG TAB) */}
        {/* YÊU CẦU QUAN TRỌNG: KHÔNG DÙNG TAB, KHÔNG ACCORDION ẨN NỘI DUNG CHÍNH */}
        {/* ========================================================= */}
        {defaultArticleContent && (
          <section className="product-article-continuous-card">
            <div className="article-continuous-header">
              <div className="article-header-tag">
                <span className="tag-sparkle-circle">
                  <Sparkles size={17} />
                </span>
                <span className="tag-main-text">CHI TIẾT SẢN PHẨM &amp; THÔNG SỐ KỸ THUẬT</span>
              </div>
            </div>

            {/* DÒNG NỘI DUNG BÀI VIẾT HIỂN THỊ LIÊN TỤC TRÊN CÙNG MỘT TRANG */}
            <div
              className="product-article-rendered-stream"
              dangerouslySetInnerHTML={{ __html: defaultArticleContent }}
            />
          </section>
        )}

        {/* ========================================================= */}
        {/* 3. KHU VỰC BẢNG GIÁ SẢN PHẨM (CALLOUT BANNER TO PRICING) */}
        {/* ========================================================= */}
        <section className="dedicated-pricing-callout-card">
          <div className="pricing-callout-left">
            <span className="callout-pill-tag">
              <Tag size={14} /> BẢNG BÁO GIÁ KỸ THUẬT CHÍNH THỨC
            </span>
            <h3 className="callout-heading">
              <span className="callout-title-desktop">Bảng báo giá chi tiết theo kích thước cho {extendedDetails.title}</span>
              <span className="callout-title-mobile">Bảng giá chi tiết theo diện tích (m²)</span>
            </h3>
            <p className="callout-desc-desktop">
              Tra cứu đơn giá minh bạch theo diện tích công trình (trên 8m², từ 6m² đến 8m², từ 4m² đến 6m²), tùy chọn nâng cấp Ray Inox đặc và chi phí vận chuyển lắp đặt trọn gói.
            </p>
            <div className="callout-mobile-features">
              <div className="cm-feat-item">
                <CheckCircle2 size={14} className="cm-feat-icon" />
                <span>Báo giá theo m² chuẩn xưởng</span>
              </div>
              <div className="cm-feat-item">
                <CheckCircle2 size={14} className="cm-feat-icon" />
                <span>Khảo sát đo đạc 0đ tận nơi</span>
              </div>
            </div>
          </div>
          <div className="pricing-callout-right">
            <button
              type="button"
              className="btn-callout-view-pricing"
              onClick={() => {
                const { icon, ...serializableProduct } = extendedDetails;
                navigate(extendedDetails.pricingUrl || `/bang-gia/${extendedDetails.code}`, {
                  state: { product: serializableProduct }
                });
              }}
            >
              <Tag size={16} />
              <span className="btn-text-desktop">XEM BẢNG BÁO GIÁ KỸ THUẬT</span>
              <span className="btn-text-mobile">Xem bảng giá chi tiết</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 4. CÂU HỎI THƯỜNG GẶP (FAQ ACCORDION) */}
        {/* ========================================================= */}
        {extendedDetails.faq && extendedDetails.faq.length > 0 && (
          <section className="product-faq-accordion-section">
            <div className="faq-section-header">
              <span className="sub-badge">GIẢI ĐÁP THẮC MẮC</span>
              <h2 className="faq-heading-desktop">Câu hỏi thường gặp về {extendedDetails.title}</h2>
              <h2 className="faq-heading-mobile">Câu hỏi thường gặp {extendedDetails.code ? `(${extendedDetails.code})` : ''}</h2>
              <p>Tổng hợp những giải đáp hữu ích nhất từ đội ngũ kỹ sư Boss Đà Nẵng</p>
            </div>

            <div className="faq-accordion-list">
              {extendedDetails.faq.map((item, fIdx) => {
                const isOpen = openFaqIndex === fIdx;
                return (
                  <div
                    key={fIdx}
                    className={`faq-accordion-item ${isOpen ? "open" : ""}`}
                  >
                    <button
                      type="button"
                      className="faq-question-button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : fIdx)}
                    >
                      <span className="q-icon-wrap">
                        <HelpCircle size={18} />
                      </span>
                      <span className="q-text">{item.q}</span>
                      <ChevronDown size={18} className="chevron-toggle" />
                    </button>
                    {isOpen && (
                      <div className="faq-answer-pane">
                        <p>{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* 5. SẢN PHẨM LIÊN QUAN (RELATED PRODUCTS) */}
        {/* ========================================================= */}
        {relatedProducts.length > 0 && (
          <section className="related-products-section">
            <div className="related-section-header">
              <div>
                <span className="sub-badge">GỢI Ý THÊM</span>
                <h2 className="related-h2-desktop">Sản phẩm liên quan cùng danh mục</h2>
                <h2 className="related-h2-mobile">Sản phẩm liên quan</h2>
              </div>
              <Link to="/san-pham" className="view-all-link">
                <span className="view-all-text-desktop">Xem toàn bộ danh mục</span>
                <span className="view-all-text-mobile">Xem tất cả</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            {/* Marquee chạy chuyển động mượt mà liên tục từ bên trái qua phải */}
            <div className="related-products-marquee-wrapper">
              <div
                className={`related-products-marquee-track ${isRelMarqueePaused ? "paused" : ""}`}
                onTouchStart={handleMarqueeTouchStart}
                onTouchEnd={handleMarqueeTouchEnd}
                onMouseEnter={() => setIsRelMarqueePaused(true)}
                onMouseLeave={() => setIsRelMarqueePaused(false)}
              >
                {marqueeRelatedItems.map((relProd, idx) =>
                  renderRelatedCard(relProd, `rel-${idx}`)
                )}
              </div>
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* 6. KÊU GỌI LIÊN HỆ (CTA FINAL BANNER) */}
        {/* ========================================================= */}
        <section className="final-consultation-cta-banner">
          <div className="cta-banner-content">
            <span className="cta-highlight-badge">TƯ VẤN CÔNG TRÌNH MIỄN PHÍ</span>
            <h2 className="cta-title-desktop">Bạn đang tìm giải pháp phù hợp cho công trình của mình?</h2>
            <h2 className="cta-title-mobile">Bạn đang tìm giải pháp phù hợp cho công trình?</h2>
            <p className="cta-desc-desktop">
              Kỹ sư chuyên môn của Boss Đà Nẵng luôn sẵn sàng đến tận chân công trình khảo sát đo đạc thực tế, tư vấn quy cách kỹ thuật và gửi dự toán chính xác hoàn toàn <strong>MIỄN PHÍ</strong> trong vòng 24h.
            </p>
            <p className="cta-desc-mobile">
              Kỹ sư Boss Đà Nẵng khảo sát đo đạc thực tế & gửi dự toán chính xác hoàn toàn <strong>MIỄN PHÍ</strong> trong vòng 24h.
            </p>
            <div className="cta-action-buttons-row">
              <a href="tel:0904678323" className="cta-btn-phone">
                <PhoneCall size={18} />
                <span className="cta-btn-text-desktop">GỌI NGAY: 0904.678.323</span>
                <span className="cta-btn-text-mobile">Gọi ngay</span>
              </a>
              <a
                href="https://zalo.me/0904678323"
                target="_blank"
                rel="noopener noreferrer"
                className="cta-btn-zalo"
              >
                <MessageCircle size={18} />
                <span className="cta-btn-text-desktop">CHAT ZALO TƯ VẤN</span>
                <span className="cta-btn-text-mobile">Chat Zalo</span>
              </a>
              <button
                type="button"
                className="cta-btn-form"
                onClick={() => setIsQuoteModalOpen(true)}
              >
                <Send size={18} />
                <span className="cta-btn-text-desktop">NHẬN DỰ TOÁN BÁO GIÁ</span>
                <span className="cta-btn-text-mobile">Báo giá</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ========================================================= */}
      {/* POPUP MODAL: YÊU CẦU BÁO GIÁ NHANH */}
      {/* ========================================================= */}
      {isQuoteModalOpen && (
        <div className="quote-modal-backdrop" onClick={() => setIsQuoteModalOpen(false)}>
          <div
            className="quote-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setIsQuoteModalOpen(false)}
            >
              <X size={20} />
            </button>

            <div className="modal-header">
              <div className="modal-icon-badge">
                <ShoppingBag size={24} />
              </div>
              <h3>Đăng Ký Nhận Báo Giá Nhanh</h3>
              <p>
                Dành cho sản phẩm: <strong>{extendedDetails.title}</strong> (Mã: {extendedDetails.code})
              </p>
            </div>

            {quoteSubmitted ? (
              <div className="modal-success-state">
                <CheckCircle2 size={54} className="success-icon" />
                <h4>Gửi Yêu Cầu Thành Công!</h4>
                <p>
                  Cảm ơn bạn đã quan tâm. Kỹ sư Boss Đà Nẵng sẽ liên hệ lại qua số điện thoại của bạn trong ít phút để tư vấn và gửi bảng giá chi tiết.
                </p>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="quote-modal-form">
                <div className="form-group">
                  <label>Họ và tên của bạn:</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Nguyễn Văn An"
                    value={quoteFormData.fullName}
                    onChange={(e) =>
                      setQuoteFormData({ ...quoteFormData, fullName: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>
                    Số điện thoại liên hệ <span className="req">*</span>:
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Ví dụ: 0904 123 456"
                    value={quoteFormData.phone}
                    onChange={(e) =>
                      setQuoteFormData({ ...quoteFormData, phone: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Kích thước dự kiến (Rộng x Cao mét):</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Rộng 3.5m x Cao 3.2m (hoặc chưa rõ)"
                    value={quoteFormData.dimensions}
                    onChange={(e) =>
                      setQuoteFormData({ ...quoteFormData, dimensions: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Địa chỉ công trình lắp đặt:</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Quận Hải Châu, TP. Đà Nẵng"
                    value={quoteFormData.address}
                    onChange={(e) =>
                      setQuoteFormData({ ...quoteFormData, address: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Yêu cầu hoặc ghi chú thêm:</label>
                  <textarea
                    rows={3}
                    placeholder="Ghi chú thêm về yêu cầu khảo sát, màu sắc mong muốn..."
                    value={quoteFormData.note}
                    onChange={(e) =>
                      setQuoteFormData({ ...quoteFormData, note: e.target.value })
                    }
                  />
                </div>

                <button type="submit" className="btn-modal-submit">
                  <Send size={16} /> GỬI YÊU CẦU BÁO GIÁ MIỄN PHÍ
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
