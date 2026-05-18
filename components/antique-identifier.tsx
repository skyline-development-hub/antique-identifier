"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Upload,
  X,
  Loader2,
  Package,
  DollarSign,
  FileText,
  Search,
  Camera,
  AlertCircle,
  Plus,
  ChevronDown,
  ChevronRight,
  Check,
  Clock,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  RefreshCw,
} from "lucide-react";

// --- Types ---

const STATUS = {
  PENDING: "pending",
  PROCESSING: "processing",
  SEARCHING: "searching",
  REVIEW: "review",
  REFINING: "refining",
  COMPLETED: "completed",
  ERROR: "error",
} as const;

type StatusValue = (typeof STATUS)[keyof typeof STATUS];

interface ItemImage {
  file: File;
  preview: string;
  name: string;
}

interface Match {
  title: string;
  description: string;
  price?: string;
  source?: string;
  url?: string;
  imageUrl?: string;
  confidence: number;
  match_reasoning?: string;
  additional_info?: string;
  approved?: boolean;
  rejected?: boolean;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Item {
  id: string;
  name: string;
  images: ItemImage[];
  purchasePrice: number | null;
  status: StatusValue;
  result: any;
  error: string | null;
  matches?: Match[];
  searchSummary?: string;
  thumbnail?: string;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// --- Helpers ---

/** Resize an image file to max 1500px and compress as JPEG for smaller payloads */
function resizeImage(file: File, maxDim = 1500, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      resolve(dataUrl.split(",")[1]);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

// --- Sub-components ---

function ItemCard({
  item,
  onRemove,
  onAddImages,
  onSelect,
  isSelected,
  isProcessing,
}: {
  item: Item;
  onRemove: (id: string) => void;
  onAddImages: (id: string, files: FileList) => void;
  onSelect: (id: string) => void;
  isSelected: boolean;
  isProcessing: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const statusColors: Record<StatusValue, string> = {
    [STATUS.PENDING]: "bg-cream text-sand",
    [STATUS.PROCESSING]: "bg-terracotta-light text-sienna",
    [STATUS.SEARCHING]: "bg-ochre-light text-ochre",
    [STATUS.REVIEW]: "bg-ochre-light text-ochre",
    [STATUS.REFINING]: "bg-terracotta-light text-sienna",
    [STATUS.COMPLETED]: "bg-sage-light text-sage",
    [STATUS.ERROR]: "bg-rust-light text-rust",
  };

  const statusIcons: Record<StatusValue, React.ReactNode> = {
    [STATUS.PENDING]: <Clock className="w-3.5 h-3.5" />,
    [STATUS.PROCESSING]: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
    [STATUS.SEARCHING]: <Search className="w-3.5 h-3.5 animate-pulse" />,
    [STATUS.REVIEW]: <Sparkles className="w-3.5 h-3.5" />,
    [STATUS.REFINING]: <RefreshCw className="w-3.5 h-3.5 animate-spin" />,
    [STATUS.COMPLETED]: <Check className="w-3.5 h-3.5" />,
    [STATUS.ERROR]: <AlertCircle className="w-3.5 h-3.5" />,
  };

  const statusLabels: Record<StatusValue, string> = {
    [STATUS.PENDING]: "pending",
    [STATUS.PROCESSING]: "analyzing",
    [STATUS.SEARCHING]: "searching",
    [STATUS.REVIEW]: "needs review",
    [STATUS.REFINING]: "refining",
    [STATUS.COMPLETED]: "completed",
    [STATUS.ERROR]: "error",
  };

  return (
    <div
      className={`card-elevated rounded-lg transition-all ${
        isSelected
          ? "!border-sienna !shadow-[0_2px_4px_rgba(139,94,60,0.15),0_8px_16px_rgba(139,94,60,0.08)]"
          : item.status === STATUS.REVIEW
            ? "!border-ochre"
            : ""
      } ${item.status === STATUS.COMPLETED || item.status === STATUS.REVIEW ? "cursor-pointer" : ""}`}
      onClick={() =>
        (item.status === STATUS.COMPLETED || item.status === STATUS.REVIEW) && onSelect(item.id)
      }
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Thumbnail */}
          <div className="w-16 h-16 thumbnail bg-cream flex-shrink-0">
            {item.images.length > 0 ? (
              <img
                src={item.images[0].preview}
                alt="Item thumbnail"
                className="w-full h-full object-cover"
              />
            ) : item.thumbnail ? (
              <img
                src={`data:image/jpeg;base64,${item.thumbnail}`}
                alt="Item thumbnail"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sand">
                <Camera className="w-6 h-6" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-display font-medium text-walnut truncate tracking-wide">
                {item.result?.identification?.item_name || item.name}
              </h3>
              <span
                className={`badge inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${statusColors[item.status]}`}
              >
                {statusIcons[item.status]}
                {statusLabels[item.status]}
              </span>
            </div>

            <p className="text-sm text-umber/60">
              {item.images.length} photo{item.images.length !== 1 ? "s" : ""}
              {item.purchasePrice !== null && (
                <span className="ml-2 text-umber/70">
                  Cost: ${item.purchasePrice.toFixed(2)}
                </span>
              )}
              {item.result?.pricing && (
                <>
                  <span className="ml-2 text-sienna font-medium">
                    ${item.result.pricing.mid} suggested
                  </span>
                  {item.purchasePrice !== null && (
                    <span
                      className={`ml-2 font-medium ${
                        item.result.pricing.mid - item.purchasePrice > 0
                          ? "text-sage"
                          : "text-rust"
                      }`}
                    >
                      ({item.result.pricing.mid - item.purchasePrice > 0 ? "+" : ""}$
                      {(item.result.pricing.mid - item.purchasePrice).toFixed(2)} profit)
                    </span>
                  )}
                </>
              )}
            </p>

            {item.error && <p className="text-sm text-rust mt-1">{item.error}</p>}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            {item.status === STATUS.PENDING && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="p-2 text-sand hover:text-sienna hover:bg-linen rounded-md transition-colors"
                  title="Add more photos"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => e.target.files && onAddImages(item.id, e.target.files)}
                  className="hidden"
                />
              </>
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
              }}
              className="p-2 text-sand hover:text-umber hover:bg-linen rounded-md transition-colors"
            >
              {expanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            {!isProcessing && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(item.id);
                }}
                className="p-2 text-sand hover:text-rust hover:bg-rust-light rounded-md transition-colors"
                title="Remove item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Expanded view */}
        {expanded && (
          <div className="mt-4 pt-4 border-t border-cream">
            <div className="grid grid-cols-5 gap-2">
              {item.images.map((img, idx) => (
                <div key={idx} className="aspect-square thumbnail bg-cream">
                  <img
                    src={img.preview}
                    alt={`Photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultsPanel({
  item,
  onClose,
  onApproveMatch,
  onRejectMatch,
  onSkipMatches,
  onConfirmMatches,
}: {
  item: Item;
  onClose: () => void;
  onApproveMatch: (itemId: string, idx: number) => void;
  onRejectMatch: (itemId: string, idx: number) => void;
  onSkipMatches: (itemId: string) => void;
  onConfirmMatches: (itemId: string) => void;
}) {
  const [activeTab, setActiveTab] = useState(
    item?.status === STATUS.REVIEW ? "matches" : "identification"
  );
  const result = item?.result;
  const purchasePrice = item?.purchasePrice;
  const matches = item?.matches || [];

  if (!result) return null;

  const tabs = [
    { id: "identification", label: "ID", icon: Search },
    {
      id: "matches",
      label: "Matches",
      icon: Sparkles,
      highlight: item?.status === STATUS.REVIEW,
    },
    { id: "authentication", label: "Auth", icon: Camera },
    { id: "listing", label: "Listing", icon: FileText },
    { id: "pricing", label: "Price", icon: DollarSign },
  ];

  return (
    <div className="card-results rounded-xl overflow-hidden">
      <div className="p-4 bg-linen border-b border-cream flex items-center justify-between">
        <h3 className="font-display font-semibold text-walnut text-lg tracking-wide">
          {result.identification?.item_name}
        </h3>
        <button onClick={onClose} className="p-1.5 hover:bg-cream rounded-md transition-colors">
          <X className="w-4 h-4 text-sienna" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-cream overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab-refined ${
              activeTab === tab.id
                ? "active"
                : tab.highlight
                  ? "highlight"
                  : ""
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
            {tab.id === "matches" && matches.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[0.6rem] bg-ochre-light text-ochre rounded-full font-semibold">
                {matches.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4 max-h-96 overflow-y-auto">
        {activeTab === "identification" && result.identification && (
          <div className="space-y-3">
            <div>
              <h3 className="text-xl font-display font-semibold text-walnut tracking-wide">
                {result.identification.item_name}
              </h3>
              <p className="text-sienna font-display font-medium tracking-wide">
                {result.identification.period} &bull; {result.identification.circa}
              </p>
              {result.identification.maker_confidence && (
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-display font-medium tracking-wide ${
                    result.identification.maker_confidence === "Confirmed"
                      ? "bg-sage-light text-sage"
                      : result.identification.maker_confidence === "Likely"
                        ? "bg-terracotta-light text-sienna"
                        : result.identification.maker_confidence === "Possible"
                          ? "bg-ochre-light text-ochre"
                          : "bg-cream text-sand"
                  }`}
                >
                  Maker: {result.identification.maker_confidence}
                </span>
              )}
            </div>

            <p className="text-umber leading-relaxed">{result.identification.summary}</p>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="detail-cell">
                <span className="text-sand font-display text-xs uppercase tracking-wider">Category</span>
                <div className="text-umber mt-0.5">{result.identification.category}</div>
              </div>
              <div className="detail-cell">
                <span className="text-sand font-display text-xs uppercase tracking-wider">Origin</span>
                <div className="text-umber mt-0.5">{result.identification.origin}</div>
              </div>
              <div className="detail-cell">
                <span className="text-sand font-display text-xs uppercase tracking-wider">Maker</span>
                <div className="text-umber mt-0.5">{result.identification.maker}</div>
              </div>
              <div className="detail-cell">
                <span className="text-sand font-display text-xs uppercase tracking-wider">Style</span>
                <div className="text-umber mt-0.5">{result.identification.style}</div>
              </div>
              {result.identification.pattern_or_model && (
                <div className="detail-cell">
                  <span className="text-sand font-display text-xs uppercase tracking-wider">Pattern/Model</span>
                  <div className="text-umber mt-0.5">{result.identification.pattern_or_model}</div>
                </div>
              )}
              <div className="detail-cell">
                <span className="text-sand font-display text-xs uppercase tracking-wider">Materials</span>
                <div className="text-umber mt-0.5">{result.identification.materials?.join(", ")}</div>
              </div>
            </div>

            {result.identification.similar_items && (
              <div className="info-box info-box-neutral">
                <h4 className="font-display font-medium text-walnut mb-1 tracking-wide">
                  Similar Items / Possible Confusions
                </h4>
                <p className="text-umber/80">{result.identification.similar_items}</p>
              </div>
            )}

            {result.condition && (
              <div className="info-box info-box-sienna">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-display font-medium text-walnut tracking-wide">
                    Condition: {result.condition.overall}
                  </h4>
                  {result.condition.condition_impact_on_value && (
                    <span className="text-xs text-sienna font-display tracking-wide">
                      {result.condition.condition_impact_on_value}
                    </span>
                  )}
                </div>
                {result.condition.grade_explanation && (
                  <p className="text-umber/80 mb-2">{result.condition.grade_explanation}</p>
                )}
                {result.condition.issues?.length > 0 && (
                  <ul className="text-umber/80 list-disc list-inside">
                    {result.condition.issues.map((issue: string, i: number) => (
                      <li key={i}>{issue}</li>
                    ))}
                  </ul>
                )}
                {result.condition.repairs_detected?.length > 0 && (
                  <div className="mt-2">
                    <span className="font-medium text-walnut">Repairs detected:</span>
                    <ul className="list-disc list-inside text-umber/80">
                      {result.condition.repairs_detected.map((r: string, i: number) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "matches" && (
          <div className="space-y-4">
            {item.status === STATUS.REVIEW && matches.length > 0 && (
              <div className="info-box info-box-ochre text-sm">
                <strong className="text-walnut">Review matches below.</strong>{" "}
                <span className="text-umber/80">
                  Approve any that match your item to refine the identification, or skip to keep the
                  current analysis.
                </span>
              </div>
            )}

            {matches.length === 0 ? (
              <div className="text-center py-8 text-sand">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="font-display tracking-wide">No potential matches found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {matches.map((match, idx) => (
                  <div
                    key={idx}
                    className={`match-card ${
                      match.approved ? "approved" : match.rejected ? "rejected" : ""
                    }`}
                  >
                    <div className="flex gap-3">
                      {match.imageUrl && (
                        <div className="w-20 h-20 thumbnail bg-cream flex-shrink-0">
                          <img
                            src={match.imageUrl}
                            alt="Match"
                            className="w-full h-full object-cover"
                            onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-display font-medium text-walnut text-sm line-clamp-2 tracking-wide">
                          {match.title}
                        </h4>
                        <p className="text-xs text-umber/60 mt-1 line-clamp-2">
                          {match.description}
                        </p>
                        {match.price && (
                          <p className="text-sm font-medium text-sage mt-1">{match.price}</p>
                        )}
                        {match.source && (
                          <a
                            href={match.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-sienna hover:underline mt-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {match.source} <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <p className="text-xs text-ochre mt-1 font-display tracking-wide">
                          {Math.round(match.confidence * 100)}% match confidence
                        </p>
                      </div>
                    </div>

                    {!match.approved && !match.rejected && item.status === STATUS.REVIEW && (
                      <div className="flex gap-2 mt-3 pt-3 border-t border-cream">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onApproveMatch(item.id, idx);
                          }}
                          className="btn-success flex-1 py-1.5 px-3 rounded-md text-sm flex items-center justify-center gap-1"
                        >
                          <ThumbsUp className="w-4 h-4" />
                          This is it
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRejectMatch(item.id, idx);
                          }}
                          className="btn-secondary flex-1 py-1.5 px-3 rounded-md text-sm flex items-center justify-center gap-1"
                        >
                          <ThumbsDown className="w-4 h-4" />
                          Not a match
                        </button>
                      </div>
                    )}

                    {match.approved && (
                      <div className="mt-2 pt-2 border-t border-sage-light text-xs text-sage font-display font-medium tracking-wide flex items-center gap-1">
                        <Check className="w-3 h-3" /> Approved — will refine identification
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {item.status === STATUS.REVIEW && (
              <div className="space-y-2">
                {matches.some((m) => m.approved) && (
                  <button
                    onClick={() => onConfirmMatches(item.id)}
                    className="btn-success w-full py-2 rounded-lg text-sm flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    Confirm &amp; Refine with {matches.filter((m) => m.approved).length} Match
                    {matches.filter((m) => m.approved).length !== 1 ? "es" : ""}
                  </button>
                )}
                <button
                  onClick={() => onSkipMatches(item.id)}
                  className="btn-secondary w-full py-2 rounded-lg text-sm"
                >
                  Skip — Use Original Analysis
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "authentication" && result.authentication && (
          <div className="space-y-4 text-sm">
            {result.authentication.authentication_confidence && (
              <div
                className={`p-2.5 rounded-lg text-center font-display font-medium tracking-wide ${
                  result.authentication.authentication_confidence === "High"
                    ? "bg-sage-light text-sage"
                    : result.authentication.authentication_confidence === "Medium"
                      ? "bg-ochre-light text-ochre"
                      : "bg-rust-light text-rust"
                }`}
              >
                Authentication Confidence: {result.authentication.authentication_confidence}
              </div>
            )}

            {result.authentication.marks_and_signatures && (
              <div className="info-box info-box-neutral">
                <h4 className="font-display font-medium mb-2 flex items-center gap-2 text-walnut tracking-wide">
                  Marks &amp; Signatures
                  <span
                    className={`badge px-1.5 py-0.5 rounded ${
                      result.authentication.marks_and_signatures.found
                        ? "bg-sage-light text-sage"
                        : "bg-cream text-sand"
                    }`}
                  >
                    {result.authentication.marks_and_signatures.found ? "Found" : "Not Found"}
                  </span>
                </h4>
                {result.authentication.marks_and_signatures.description && (
                  <p className="text-umber/80 mb-1">
                    {result.authentication.marks_and_signatures.description}
                  </p>
                )}
                {result.authentication.marks_and_signatures.interpretation && (
                  <p className="text-umber/60 italic">
                    {result.authentication.marks_and_signatures.interpretation}
                  </p>
                )}
              </div>
            )}

            {result.authentication.age_indicators?.length > 0 && (
              <div>
                <h4 className="font-display font-medium mb-1 text-walnut tracking-wide">Age Indicators</h4>
                <ul className="space-y-1">
                  {result.authentication.age_indicators.map((indicator: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-umber/80">
                      <Check className="w-4 h-4 text-sage mt-0.5 flex-shrink-0" />
                      <span>{indicator}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.authentication.construction_analysis && (
              <div>
                <h4 className="font-display font-medium mb-1 text-walnut tracking-wide">Construction Analysis</h4>
                <p className="text-umber/80">{result.authentication.construction_analysis}</p>
              </div>
            )}

            <div>
              <h4 className="font-display font-medium mb-1 text-walnut tracking-wide">Key Authenticating Features</h4>
              <ul className="space-y-1">
                {result.authentication.key_features?.map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <Camera className="w-4 h-4 text-sienna mt-0.5 flex-shrink-0" />
                    <span className="text-umber/80">{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {result.authentication.photos_needed?.length > 0 && (
              <div className="info-box info-box-neutral">
                <h4 className="font-display font-medium text-walnut mb-1 tracking-wide">
                  Additional Photos Recommended
                </h4>
                <ul className="text-umber/80 list-disc list-inside">
                  {result.authentication.photos_needed.map((p: string, i: number) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.authentication.red_flags?.length > 0 && (
              <div className="info-box info-box-rust">
                <h4 className="font-display font-medium text-rust mb-1 tracking-wide">
                  Red Flags to Watch For
                </h4>
                <ul className="text-rust list-disc list-inside">
                  {result.authentication.red_flags.map((f: string, i: number) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === "listing" && result.listing && (
          <div className="space-y-3 text-sm">
            <div>
              <label className="text-sand font-display text-xs uppercase tracking-wider">
                Title ({result.listing.title?.length || 0}/80)
              </label>
              <div className="detail-cell font-medium text-walnut mt-1">{result.listing.title}</div>
            </div>
            <div>
              <label className="text-sand font-display text-xs uppercase tracking-wider">Category</label>
              <div className="detail-cell text-umber mt-1">{result.listing.category}</div>
            </div>
            <div>
              <label className="text-sand font-display text-xs uppercase tracking-wider">Item Specifics</label>
              <div className="detail-cell grid grid-cols-2 gap-1 mt-1">
                {result.listing.specifics &&
                  Object.entries(result.listing.specifics).map(
                    ([key, value]) =>
                      value && (
                        <div key={key}>
                          <span className="text-sand">{key}:</span>{" "}
                          <span className="text-umber">{value as string}</span>
                        </div>
                      )
                  )}
              </div>
            </div>
            <div>
              <label className="text-sand font-display text-xs uppercase tracking-wider">Description</label>
              <div className="detail-cell whitespace-pre-wrap text-umber/80 max-h-40 overflow-y-auto mt-1">
                {result.listing.description}
              </div>
            </div>
            {result.listing.search_keywords?.length > 0 && (
              <div>
                <label className="text-sand font-display text-xs uppercase tracking-wider">
                  Search Keywords
                </label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {result.listing.search_keywords.map((kw: string, i: number) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 bg-linen text-sienna rounded text-xs font-display tracking-wide"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <button
              onClick={() => {
                navigator.clipboard.writeText(
                  `${result.listing.title}\n\n${result.listing.description}`
                );
              }}
              className="btn-secondary w-full py-2 rounded-lg text-sm"
            >
              Copy Listing
            </button>
          </div>
        )}

        {activeTab === "pricing" && result.pricing && (
          <div className="space-y-3">
            {purchasePrice !== null && (
              <div className="detail-cell text-center py-3">
                <p className="text-sand font-display text-xs uppercase tracking-wider">Your Cost</p>
                <p className="text-xl font-display font-semibold text-walnut">${purchasePrice.toFixed(2)}</p>
              </div>
            )}

            {result.pricing.pricing_confidence && (
              <div
                className={`p-2.5 rounded-lg text-center text-sm font-display font-medium tracking-wide ${
                  result.pricing.pricing_confidence === "High"
                    ? "bg-sage-light text-sage"
                    : result.pricing.pricing_confidence === "Medium"
                      ? "bg-ochre-light text-ochre"
                      : "bg-rust-light text-rust"
                }`}
              >
                Pricing Confidence: {result.pricing.pricing_confidence}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="detail-cell py-3">
                <p className="text-sand font-display text-xs uppercase tracking-wider">Low</p>
                <p className="text-xl font-display font-semibold text-umber">${result.pricing.low}</p>
                {purchasePrice !== null && (
                  <p
                    className={`text-xs font-medium ${result.pricing.low - purchasePrice > 0 ? "text-sage" : "text-rust"}`}
                  >
                    {result.pricing.low - purchasePrice > 0 ? "+" : ""}$
                    {(result.pricing.low - purchasePrice).toFixed(2)}
                  </p>
                )}
              </div>
              <div className="py-3 rounded-lg bg-linen border border-sienna/30 shadow-[inset_0_1px_3px_rgba(139,94,60,0.08)]">
                <p className="text-sienna font-display text-xs uppercase tracking-wider">Suggested</p>
                <p className="text-xl font-display font-bold text-sienna">${result.pricing.mid}</p>
                {purchasePrice !== null && (
                  <p
                    className={`text-xs font-medium ${result.pricing.mid - purchasePrice > 0 ? "text-sage" : "text-rust"}`}
                  >
                    {result.pricing.mid - purchasePrice > 0 ? "+" : ""}$
                    {(result.pricing.mid - purchasePrice).toFixed(2)}
                    <span className="text-sand ml-1">
                      (
                      {(
                        ((result.pricing.mid - purchasePrice) / purchasePrice) *
                        100
                      ).toFixed(0)}
                      %)
                    </span>
                  </p>
                )}
              </div>
              <div className="detail-cell py-3">
                <p className="text-sand font-display text-xs uppercase tracking-wider">High</p>
                <p className="text-xl font-display font-semibold text-umber">${result.pricing.high}</p>
                {purchasePrice !== null && (
                  <p
                    className={`text-xs font-medium ${result.pricing.high - purchasePrice > 0 ? "text-sage" : "text-rust"}`}
                  >
                    {result.pricing.high - purchasePrice > 0 ? "+" : ""}$
                    {(result.pricing.high - purchasePrice).toFixed(2)}
                  </p>
                )}
              </div>
            </div>

            {result.pricing.comparable_sales && (
              <div className="info-box info-box-sage">
                <h4 className="font-display font-medium text-sage mb-1 tracking-wide">Comparable Sales</h4>
                <p className="text-umber/80">{result.pricing.comparable_sales}</p>
              </div>
            )}

            {result.pricing.value_factors?.length > 0 && (
              <div className="text-sm">
                <h4 className="font-display font-medium mb-1 text-walnut tracking-wide">Key Value Factors</h4>
                <ul className="text-umber/70 list-disc list-inside">
                  {result.pricing.value_factors.map((f: string, i: number) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="info-box info-box-neutral text-sm">
              <p className="text-umber/80">{result.pricing.reasoning}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// --- Main Component ---

export default function AntiqueIdentifierBatch() {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [newItemImages, setNewItemImages] = useState<ItemImage[]>([]);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCost, setNewItemCost] = useState("");
  const processingRef = useRef(false);

  const selectedItem = items.find((i) => i.id === selectedItemId);

  // --- Persistence ---

  const persistItem = useCallback(async (item: Item, thumbnail?: string) => {
    try {
      await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          name: item.result?.identification?.item_name || item.name,
          purchasePrice: item.purchasePrice,
          status: item.status,
          result: item.result,
          error: item.error,
          matches: item.matches,
          thumbnail,
          createdAt: new Date().toISOString(),
        }),
      });
    } catch {
      // Silent — persistence is best-effort
    }
  }, []);

  const deletePersistedItem = useCallback(async (id: string) => {
    try {
      await fetch(`/api/items?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      // Silent
    }
  }, []);

  // Load persisted items on mount
  useEffect(() => {
    fetch("/api/items")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: Array<{
        id: string;
        name: string;
        purchasePrice: number | null;
        status: string;
        result: Record<string, unknown> | null;
        error: string | null;
        matches?: Match[];
        thumbnail?: string;
      }>) => {
        const serverItems: Item[] = data.map((p) => ({
          id: p.id,
          name: p.name,
          images: [],
          purchasePrice: p.purchasePrice,
          status: (p.status as StatusValue) || STATUS.COMPLETED,
          result: p.result,
          error: p.error,
          matches: p.matches,
          thumbnail: p.thumbnail,
        }));
        setItems(serverItems);
      })
      .catch(() => {});
  }, []);

  // Add images to staging area
  const handleNewItemImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newImages: ItemImage[] = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      name: file.name,
    }));
    setNewItemImages((prev) => [...prev, ...newImages].slice(0, 5));
  };

  // Create item from staged images
  const createItem = () => {
    if (newItemImages.length === 0) return;

    const newItem: Item = {
      id: Date.now().toString(),
      name: newItemName || `Item ${items.length + 1}`,
      images: newItemImages,
      purchasePrice: newItemCost ? parseFloat(newItemCost) : null,
      status: STATUS.PENDING,
      result: null,
      error: null,
    };

    setItems((prev) => [...prev, newItem]);
    setNewItemImages([]);
    setNewItemName("");
    setNewItemCost("");
  };

  // Add more images to existing item
  const addImagesToItem = (itemId: string, files: FileList) => {
    const newImages: ItemImage[] = Array.from(files).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      name: file.name,
    }));

    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          return { ...item, images: [...item.images, ...newImages].slice(0, 5) };
        }
        return item;
      })
    );
  };

  // Remove item
  const removeItem = (itemId: string) => {
    setItems((prev) => {
      const item = prev.find((i) => i.id === itemId);
      item?.images.forEach((img) => URL.revokeObjectURL(img.preview));
      return prev.filter((i) => i.id !== itemId);
    });
    if (selectedItemId === itemId) setSelectedItemId(null);
    deletePersistedItem(itemId);
  };

  // --- API calls (go through server routes) ---

  const analyzeItem = async (item: Item) => {
    const imageData = await Promise.all(
      item.images.map(async (img) => ({
        base64: await resizeImage(img.file),
        mediaType: "image/jpeg",
      }))
    );

    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        images: imageData,
        name: item.name,
        purchasePrice: item.purchasePrice,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Analysis failed");
    return data;
  };

  const searchForMatches = async (item: Item, result: Item["result"]) => {
    const firstImage = item.images[0];
    const base64 = await resizeImage(firstImage.file);

    const res = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image: { base64, mediaType: "image/jpeg" },
        identification: result.identification,
      }),
    });

    const data = await res.json();
    return data;
  };

  const refineWithMatches = async (item: Item, approvedMatches: Match[]) => {
    const imageData = await Promise.all(
      item.images.map(async (img) => ({
        base64: await resizeImage(img.file),
        mediaType: "image/jpeg",
      }))
    );

    const res = await fetch("/api/refine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        images: imageData,
        originalResult: item.result,
        approvedMatches,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Refinement failed");
    return data;
  };

  // --- Match handling ---

  const handleApproveMatch = (itemId: string, matchIndex: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const updatedMatches = [...(item.matches || [])];
          updatedMatches[matchIndex] = { ...updatedMatches[matchIndex], approved: true, rejected: false };
          return { ...item, matches: updatedMatches };
        }
        return item;
      })
    );
  };

  const handleRejectMatch = (itemId: string, matchIndex: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const updatedMatches = [...(item.matches || [])];
          updatedMatches[matchIndex] = { ...updatedMatches[matchIndex], approved: false, rejected: true };
          return { ...item, matches: updatedMatches };
        }
        return item;
      })
    );
  };

  const handleSkipMatches = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, status: STATUS.COMPLETED } : i))
    );
    if (item) persistItem({ ...item, status: STATUS.COMPLETED }, item.thumbnail);
  };

  const handleConfirmMatches = async (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    const approved = (item.matches || []).filter((m) => m.approved);

    if (approved.length === 0) {
      setItems((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, status: STATUS.COMPLETED } : i))
      );
      return;
    }

    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, status: STATUS.REFINING } : i))
    );

    try {
      const refinedResult = await refineWithMatches(item, approved);
      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, status: STATUS.COMPLETED, result: refinedResult } : i
        )
      );
      persistItem({ ...item, status: STATUS.COMPLETED, result: refinedResult }, item.thumbnail);
    } catch {
      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId
            ? { ...i, status: STATUS.COMPLETED, error: "Refinement failed, using original analysis" }
            : i
        )
      );
      persistItem({ ...item, status: STATUS.COMPLETED, error: "Refinement failed, using original analysis" }, item.thumbnail);
    }
  };

  // --- Queue processing ---

  const processQueue = async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    setIsProcessing(true);

    const pendingItems = items.filter((i) => i.status === STATUS.PENDING);

    for (const item of pendingItems) {
      if (!processingRef.current) break;

      // Step 1: Analyze
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: STATUS.PROCESSING } : i))
      );

      try {
        const result = await analyzeItem(item);

        // Step 2: Search
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, status: STATUS.SEARCHING, result } : i))
        );

        const searchResults = await searchForMatches(item, result);
        const matches: Match[] = searchResults.matches || [];

        // Generate thumbnail for persistence
        const thumbnail = item.images.length > 0
          ? await resizeImage(item.images[0].file, 300, 0.6)
          : undefined;

        if (matches.length > 0) {
          setItems((prev) =>
            prev.map((i) =>
              i.id === item.id
                ? { ...i, status: STATUS.REVIEW, matches, searchSummary: searchResults.search_summary, thumbnail }
                : i
            )
          );
          setSelectedItemId(item.id);
        } else {
          const completedItem = { ...item, status: STATUS.COMPLETED as StatusValue, result, matches: [], thumbnail };
          setItems((prev) =>
            prev.map((i) =>
              i.id === item.id ? { ...i, status: STATUS.COMPLETED, result, matches: [], thumbnail } : i
            )
          );
          persistItem(completedItem, thumbnail);
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Analysis failed";
        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id ? { ...i, status: STATUS.ERROR, error: message } : i
          )
        );
      }
    }

    processingRef.current = false;
    setIsProcessing(false);
  };

  const stopProcessing = () => {
    processingRef.current = false;
    setIsProcessing(false);
  };

  const retryFailed = () => {
    setItems((prev) =>
      prev.map((i) => (i.status === STATUS.ERROR ? { ...i, status: STATUS.PENDING, error: null } : i))
    );
  };

  const pendingCount = items.filter((i) => i.status === STATUS.PENDING).length;
  const reviewCount = items.filter((i) => i.status === STATUS.REVIEW).length;
  const completedCount = items.filter((i) => i.status === STATUS.COMPLETED).length;
  const errorCount = items.filter((i) => i.status === STATUS.ERROR).length;

  return (
    <div className="min-h-screen bg-paper p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl sm:text-4xl font-light text-walnut tracking-wider">
            Batch Antique Identifier
          </h1>
          <div className="divider-ornament mt-3 max-w-xs mx-auto">
            <span className="font-display text-xs uppercase tracking-[0.2em]">Est. AI</span>
          </div>
          <p className="text-sand text-sm mt-3 font-display tracking-wide italic">
            Add multiple items, process them all at once
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">
          {/* Left column */}
          <div className="lg:col-span-2 space-y-4">
            {/* New Item Form */}
            <div className="card-elevated rounded-xl p-5">
              <h2 className="font-display font-medium text-walnut mb-4 tracking-wider uppercase text-sm">
                Add New Item
              </h2>

              <div className="flex gap-3 mb-3">
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Item name (optional)"
                  className="input-refined flex-1 px-3 py-2.5 rounded-lg text-sm"
                />
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sand font-display">$</span>
                  <input
                    type="number"
                    value={newItemCost}
                    onChange={(e) => setNewItemCost(e.target.value)}
                    placeholder="Cost"
                    min="0"
                    step="0.01"
                    className="input-refined w-24 pl-7 pr-3 py-2.5 rounded-lg text-sm"
                  />
                </div>
                <label className="btn-secondary px-4 py-2.5 rounded-lg cursor-pointer flex items-center gap-2 text-sm">
                  <Upload className="w-4 h-4" />
                  <span className="hidden sm:inline">Add Photos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleNewItemImages}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Staged images */}
              {newItemImages.length > 0 && (
                <div className="space-y-3">
                  <div className="flex gap-2 flex-wrap">
                    {newItemImages.map((img, idx) => (
                      <div key={idx} className="relative w-16 h-16 thumbnail group">
                        <img src={img.preview} alt="" className="w-full h-full object-cover" />
                        <button
                          onClick={() => {
                            URL.revokeObjectURL(img.preview);
                            setNewItemImages((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="absolute inset-0 bg-walnut/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-md"
                        >
                          <X className="w-4 h-4 text-parchment" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={createItem}
                    className="btn-primary w-full py-2.5 rounded-lg text-sm flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Item to Queue
                  </button>
                </div>
              )}

              {newItemImages.length === 0 && (
                <p className="text-sm text-sand text-center py-5 font-display italic tracking-wide">
                  Upload photos to create a new item
                </p>
              )}
            </div>

            {/* Queue controls */}
            {items.length > 0 && (
              <div className="card-elevated rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-4 text-sm font-display tracking-wide">
                    <span className="text-umber">{items.length} items</span>
                    {pendingCount > 0 && (
                      <span className="text-sand">{pendingCount} pending</span>
                    )}
                    {reviewCount > 0 && (
                      <span className="text-ochre font-medium">
                        {reviewCount} needs review
                      </span>
                    )}
                    {completedCount > 0 && (
                      <span className="text-sage">{completedCount} done</span>
                    )}
                    {errorCount > 0 && (
                      <span className="text-rust">{errorCount} failed</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {errorCount > 0 && !isProcessing && (
                      <button
                        onClick={retryFailed}
                        className="btn-danger-outline px-3 py-1.5 text-sm rounded-lg flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Retry Failed
                      </button>
                    )}
                    {isProcessing ? (
                      <button
                        onClick={stopProcessing}
                        className="btn-secondary px-4 py-1.5 text-sm rounded-lg flex items-center gap-2"
                      >
                        <Pause className="w-4 h-4" />
                        Stop
                      </button>
                    ) : (
                      <button
                        onClick={processQueue}
                        disabled={pendingCount === 0}
                        className="btn-primary px-4 py-1.5 text-sm rounded-lg flex items-center gap-2"
                      >
                        <Play className="w-4 h-4" />
                        Process All
                      </button>
                    )}
                  </div>
                </div>

                {isProcessing && (
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${((completedCount + errorCount) / items.length) * 100}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Item list */}
            <div className="space-y-2">
              {items.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onRemove={removeItem}
                  onAddImages={addImagesToItem}
                  onSelect={setSelectedItemId}
                  isSelected={selectedItemId === item.id}
                  isProcessing={isProcessing && item.status === STATUS.PROCESSING}
                />
              ))}
            </div>

            {items.length === 0 && (
              <div className="card-inset rounded-xl p-10 text-center">
                <Package className="w-12 h-12 text-sand/40 mx-auto mb-3" />
                <p className="text-walnut font-display font-medium tracking-wider">No items yet</p>
                <p className="text-sand text-sm mt-1 font-display italic">
                  Add photos above to create your first item
                </p>
              </div>
            )}
          </div>

          {/* Right column - Results */}
          <div className="lg:col-span-1">
            {selectedItem ? (
              <div className="sticky top-4">
                <ResultsPanel
                  item={selectedItem}
                  onClose={() => setSelectedItemId(null)}
                  onApproveMatch={handleApproveMatch}
                  onRejectMatch={handleRejectMatch}
                  onSkipMatches={handleSkipMatches}
                  onConfirmMatches={handleConfirmMatches}
                />
              </div>
            ) : (
              <div className="card-inset rounded-xl p-8 text-center sticky top-4">
                <Search className="w-10 h-10 text-sand/30 mx-auto mb-3" />
                <p className="text-walnut font-display font-medium tracking-wider">No item selected</p>
                <p className="text-sand text-sm mt-1 font-display italic">
                  {reviewCount > 0
                    ? "Click an item needing review to approve matches"
                    : "Click a completed item to view its details"}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
