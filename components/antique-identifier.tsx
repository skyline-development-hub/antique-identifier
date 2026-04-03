"use client";

import React, { useState, useRef } from "react";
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
    [STATUS.PENDING]: "bg-gray-100 text-gray-600",
    [STATUS.PROCESSING]: "bg-blue-100 text-blue-600",
    [STATUS.SEARCHING]: "bg-purple-100 text-purple-600",
    [STATUS.REVIEW]: "bg-yellow-100 text-yellow-700",
    [STATUS.REFINING]: "bg-indigo-100 text-indigo-600",
    [STATUS.COMPLETED]: "bg-green-100 text-green-600",
    [STATUS.ERROR]: "bg-red-100 text-red-600",
  };

  const statusIcons: Record<StatusValue, React.ReactNode> = {
    [STATUS.PENDING]: <Clock className="w-4 h-4" />,
    [STATUS.PROCESSING]: <Loader2 className="w-4 h-4 animate-spin" />,
    [STATUS.SEARCHING]: <Search className="w-4 h-4 animate-pulse" />,
    [STATUS.REVIEW]: <Sparkles className="w-4 h-4" />,
    [STATUS.REFINING]: <RefreshCw className="w-4 h-4 animate-spin" />,
    [STATUS.COMPLETED]: <Check className="w-4 h-4" />,
    [STATUS.ERROR]: <AlertCircle className="w-4 h-4" />,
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
      className={`bg-white rounded-xl shadow-sm border-2 transition-all ${
        isSelected
          ? "border-amber-500"
          : item.status === STATUS.REVIEW
            ? "border-yellow-400"
            : "border-transparent"
      } ${item.status === STATUS.COMPLETED || item.status === STATUS.REVIEW ? "cursor-pointer" : ""}`}
      onClick={() =>
        (item.status === STATUS.COMPLETED || item.status === STATUS.REVIEW) && onSelect(item.id)
      }
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Thumbnail */}
          <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
            {item.images.length > 0 ? (
              <img
                src={item.images[0].preview}
                alt="Item thumbnail"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400">
                <Camera className="w-6 h-6" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-medium text-gray-900 truncate">
                {item.result?.identification?.item_name || item.name}
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[item.status]}`}
              >
                {statusIcons[item.status]}
                {statusLabels[item.status]}
              </span>
            </div>

            <p className="text-sm text-gray-500">
              {item.images.length} photo{item.images.length !== 1 ? "s" : ""}
              {item.purchasePrice !== null && (
                <span className="ml-2 text-gray-600">
                  Cost: ${item.purchasePrice.toFixed(2)}
                </span>
              )}
              {item.result?.pricing && (
                <>
                  <span className="ml-2 text-amber-600 font-medium">
                    ${item.result.pricing.mid} suggested
                  </span>
                  {item.purchasePrice !== null && (
                    <span
                      className={`ml-2 font-medium ${
                        item.result.pricing.mid - item.purchasePrice > 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      ({item.result.pricing.mid - item.purchasePrice > 0 ? "+" : ""}$
                      {(item.result.pricing.mid - item.purchasePrice).toFixed(2)} profit)
                    </span>
                  )}
                </>
              )}
            </p>

            {item.error && <p className="text-sm text-red-600 mt-1">{item.error}</p>}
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
                  className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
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
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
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
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Remove item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Expanded view */}
        {expanded && (
          <div className="mt-4 pt-4 border-t">
            <div className="grid grid-cols-5 gap-2">
              {item.images.map((img, idx) => (
                <div key={idx} className="aspect-square rounded-lg overflow-hidden bg-gray-100">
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
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="p-4 bg-amber-50 border-b flex items-center justify-between">
        <h3 className="font-semibold text-amber-900">{result.identification?.item_name}</h3>
        <button onClick={onClose} className="p-1 hover:bg-amber-100 rounded">
          <X className="w-5 h-5 text-amber-700" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-2 font-medium text-sm whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? "text-amber-700 border-b-2 border-amber-600 bg-amber-50"
                : tab.highlight
                  ? "text-yellow-700 bg-yellow-50 animate-pulse"
                  : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {tab.id === "matches" && matches.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-yellow-200 text-yellow-800 rounded-full">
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
              <h3 className="text-xl font-bold text-gray-900">
                {result.identification.item_name}
              </h3>
              <p className="text-amber-700">
                {result.identification.period} &bull; {result.identification.circa}
              </p>
              {result.identification.maker_confidence && (
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium ${
                    result.identification.maker_confidence === "Confirmed"
                      ? "bg-green-100 text-green-700"
                      : result.identification.maker_confidence === "Likely"
                        ? "bg-blue-100 text-blue-700"
                        : result.identification.maker_confidence === "Possible"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-gray-100 text-gray-700"
                  }`}
                >
                  Maker: {result.identification.maker_confidence}
                </span>
              )}
            </div>

            <p className="text-gray-700">{result.identification.summary}</p>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="bg-gray-50 p-2 rounded">
                <span className="text-gray-500">Category:</span> {result.identification.category}
              </div>
              <div className="bg-gray-50 p-2 rounded">
                <span className="text-gray-500">Origin:</span> {result.identification.origin}
              </div>
              <div className="bg-gray-50 p-2 rounded">
                <span className="text-gray-500">Maker:</span> {result.identification.maker}
              </div>
              <div className="bg-gray-50 p-2 rounded">
                <span className="text-gray-500">Style:</span> {result.identification.style}
              </div>
              {result.identification.pattern_or_model && (
                <div className="bg-gray-50 p-2 rounded">
                  <span className="text-gray-500">Pattern/Model:</span>{" "}
                  {result.identification.pattern_or_model}
                </div>
              )}
              <div className="bg-gray-50 p-2 rounded">
                <span className="text-gray-500">Materials:</span>{" "}
                {result.identification.materials?.join(", ")}
              </div>
            </div>

            {result.identification.similar_items && (
              <div className="p-3 bg-blue-50 rounded-lg text-sm">
                <h4 className="font-medium text-blue-900 mb-1">
                  Similar Items / Possible Confusions
                </h4>
                <p className="text-blue-800">{result.identification.similar_items}</p>
              </div>
            )}

            {result.condition && (
              <div className="p-3 bg-amber-50 rounded-lg text-sm">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-medium text-amber-900">
                    Condition: {result.condition.overall}
                  </h4>
                  {result.condition.condition_impact_on_value && (
                    <span className="text-xs text-amber-700">
                      {result.condition.condition_impact_on_value}
                    </span>
                  )}
                </div>
                {result.condition.grade_explanation && (
                  <p className="text-amber-800 mb-2">{result.condition.grade_explanation}</p>
                )}
                {result.condition.issues?.length > 0 && (
                  <ul className="text-amber-800 list-disc list-inside">
                    {result.condition.issues.map((issue: string, i: number) => (
                      <li key={i}>{issue}</li>
                    ))}
                  </ul>
                )}
                {result.condition.repairs_detected?.length > 0 && (
                  <div className="mt-2">
                    <span className="font-medium">Repairs detected:</span>
                    <ul className="list-disc list-inside">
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
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                <strong>Review matches below.</strong> Approve any that match your item to refine
                the identification, or skip to keep the current analysis.
              </div>
            )}

            {matches.length === 0 ? (
              <div className="text-center py-6 text-gray-500">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No potential matches found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {matches.map((match, idx) => (
                  <div
                    key={idx}
                    className={`p-3 border rounded-lg ${
                      match.approved
                        ? "border-green-300 bg-green-50"
                        : match.rejected
                          ? "border-gray-200 bg-gray-50 opacity-50"
                          : "border-gray-200 hover:border-amber-300"
                    }`}
                  >
                    <div className="flex gap-3">
                      {match.imageUrl && (
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                          <img
                            src={match.imageUrl}
                            alt="Match"
                            className="w-full h-full object-cover"
                            onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 text-sm line-clamp-2">
                          {match.title}
                        </h4>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {match.description}
                        </p>
                        {match.price && (
                          <p className="text-sm font-medium text-green-600 mt-1">{match.price}</p>
                        )}
                        {match.source && (
                          <a
                            href={match.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {match.source} <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <p className="text-xs text-amber-600 mt-1">
                          {Math.round(match.confidence * 100)}% match confidence
                        </p>
                      </div>
                    </div>

                    {!match.approved && !match.rejected && item.status === STATUS.REVIEW && (
                      <div className="flex gap-2 mt-3 pt-3 border-t">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onApproveMatch(item.id, idx);
                          }}
                          className="flex-1 py-1.5 px-3 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 flex items-center justify-center gap-1"
                        >
                          <ThumbsUp className="w-4 h-4" />
                          This is it
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRejectMatch(item.id, idx);
                          }}
                          className="flex-1 py-1.5 px-3 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300 flex items-center justify-center gap-1"
                        >
                          <ThumbsDown className="w-4 h-4" />
                          Not a match
                        </button>
                      </div>
                    )}

                    {match.approved && (
                      <div className="mt-2 pt-2 border-t text-xs text-green-600 font-medium flex items-center gap-1">
                        <Check className="w-3 h-3" /> Approved - will be used to refine
                        identification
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
                    className="w-full py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    Confirm &amp; Refine with {matches.filter((m) => m.approved).length} Match
                    {matches.filter((m) => m.approved).length !== 1 ? "es" : ""}
                  </button>
                )}
                <button
                  onClick={() => onSkipMatches(item.id)}
                  className="w-full py-2 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Skip - Use Original Analysis
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "authentication" && result.authentication && (
          <div className="space-y-4 text-sm">
            {result.authentication.authentication_confidence && (
              <div
                className={`p-2 rounded-lg text-center font-medium ${
                  result.authentication.authentication_confidence === "High"
                    ? "bg-green-100 text-green-800"
                    : result.authentication.authentication_confidence === "Medium"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-red-100 text-red-800"
                }`}
              >
                Authentication Confidence: {result.authentication.authentication_confidence}
              </div>
            )}

            {result.authentication.marks_and_signatures && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  Marks &amp; Signatures
                  <span
                    className={`px-1.5 py-0.5 rounded text-xs ${
                      result.authentication.marks_and_signatures.found
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {result.authentication.marks_and_signatures.found ? "Found" : "Not Found"}
                  </span>
                </h4>
                {result.authentication.marks_and_signatures.description && (
                  <p className="text-gray-700 mb-1">
                    {result.authentication.marks_and_signatures.description}
                  </p>
                )}
                {result.authentication.marks_and_signatures.interpretation && (
                  <p className="text-gray-600 italic">
                    {result.authentication.marks_and_signatures.interpretation}
                  </p>
                )}
              </div>
            )}

            {result.authentication.age_indicators?.length > 0 && (
              <div>
                <h4 className="font-medium mb-1">Age Indicators</h4>
                <ul className="space-y-1">
                  {result.authentication.age_indicators.map((indicator: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-gray-700">
                      <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>{indicator}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.authentication.construction_analysis && (
              <div>
                <h4 className="font-medium mb-1">Construction Analysis</h4>
                <p className="text-gray-700">{result.authentication.construction_analysis}</p>
              </div>
            )}

            <div>
              <h4 className="font-medium mb-1">Key Authenticating Features</h4>
              <ul className="space-y-1">
                {result.authentication.key_features?.map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <Camera className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {result.authentication.photos_needed?.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-1">Additional Photos Recommended</h4>
                <ul className="text-blue-800 list-disc list-inside">
                  {result.authentication.photos_needed.map((p: string, i: number) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.authentication.red_flags?.length > 0 && (
              <div className="p-3 bg-red-50 rounded-lg">
                <h4 className="font-medium text-red-900 mb-1">Red Flags to Watch For</h4>
                <ul className="text-red-700 list-disc list-inside">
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
              <label className="text-gray-500 text-xs">
                Title ({result.listing.title?.length || 0}/80)
              </label>
              <div className="p-2 bg-gray-50 rounded font-medium">{result.listing.title}</div>
            </div>
            <div>
              <label className="text-gray-500 text-xs">Category</label>
              <div className="p-2 bg-gray-50 rounded">{result.listing.category}</div>
            </div>
            <div>
              <label className="text-gray-500 text-xs">Item Specifics</label>
              <div className="p-2 bg-gray-50 rounded grid grid-cols-2 gap-1">
                {result.listing.specifics &&
                  Object.entries(result.listing.specifics).map(
                    ([key, value]) =>
                      value && (
                        <div key={key}>
                          <span className="text-gray-500">{key}:</span> {value as string}
                        </div>
                      )
                  )}
              </div>
            </div>
            <div>
              <label className="text-gray-500 text-xs">Description</label>
              <div className="p-2 bg-gray-50 rounded whitespace-pre-wrap text-gray-700 max-h-40 overflow-y-auto">
                {result.listing.description}
              </div>
            </div>
            {result.listing.search_keywords?.length > 0 && (
              <div>
                <label className="text-gray-500 text-xs">Search Keywords</label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {result.listing.search_keywords.map((kw: string, i: number) => (
                    <span key={i} className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded text-xs">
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
              className="w-full py-2 border border-amber-600 text-amber-700 rounded-lg text-sm font-medium hover:bg-amber-50"
            >
              Copy Listing
            </button>
          </div>
        )}

        {activeTab === "pricing" && result.pricing && (
          <div className="space-y-3">
            {purchasePrice !== null && (
              <div className="p-3 bg-gray-100 rounded-lg text-center">
                <p className="text-xs text-gray-500">Your Cost</p>
                <p className="text-xl font-bold text-gray-700">${purchasePrice.toFixed(2)}</p>
              </div>
            )}

            {result.pricing.pricing_confidence && (
              <div
                className={`p-2 rounded-lg text-center text-sm font-medium ${
                  result.pricing.pricing_confidence === "High"
                    ? "bg-green-100 text-green-800"
                    : result.pricing.pricing_confidence === "Medium"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-red-100 text-red-800"
                }`}
              >
                Pricing Confidence: {result.pricing.pricing_confidence}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">Low</p>
                <p className="text-xl font-bold text-gray-600">${result.pricing.low}</p>
                {purchasePrice !== null && (
                  <p
                    className={`text-xs font-medium ${result.pricing.low - purchasePrice > 0 ? "text-green-600" : "text-red-600"}`}
                  >
                    {result.pricing.low - purchasePrice > 0 ? "+" : ""}$
                    {(result.pricing.low - purchasePrice).toFixed(2)}
                  </p>
                )}
              </div>
              <div className="p-3 bg-amber-100 rounded-lg border-2 border-amber-300">
                <p className="text-xs text-amber-700">Suggested</p>
                <p className="text-xl font-bold text-amber-700">${result.pricing.mid}</p>
                {purchasePrice !== null && (
                  <p
                    className={`text-xs font-medium ${result.pricing.mid - purchasePrice > 0 ? "text-green-600" : "text-red-600"}`}
                  >
                    {result.pricing.mid - purchasePrice > 0 ? "+" : ""}$
                    {(result.pricing.mid - purchasePrice).toFixed(2)}
                    <span className="text-gray-500 ml-1">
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
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">High</p>
                <p className="text-xl font-bold text-gray-600">${result.pricing.high}</p>
                {purchasePrice !== null && (
                  <p
                    className={`text-xs font-medium ${result.pricing.high - purchasePrice > 0 ? "text-green-600" : "text-red-600"}`}
                  >
                    {result.pricing.high - purchasePrice > 0 ? "+" : ""}$
                    {(result.pricing.high - purchasePrice).toFixed(2)}
                  </p>
                )}
              </div>
            </div>

            {result.pricing.comparable_sales && (
              <div className="p-3 bg-green-50 rounded-lg text-sm">
                <h4 className="font-medium text-green-900 mb-1">Comparable Sales</h4>
                <p className="text-green-800">{result.pricing.comparable_sales}</p>
              </div>
            )}

            {result.pricing.value_factors?.length > 0 && (
              <div className="text-sm">
                <h4 className="font-medium mb-1">Key Value Factors</h4>
                <ul className="text-gray-600 list-disc list-inside">
                  {result.pricing.value_factors.map((f: string, i: number) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
              {result.pricing.reasoning}
            </p>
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
      body: JSON.stringify({ images: imageData }),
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
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, status: STATUS.COMPLETED } : item))
    );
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
    } catch {
      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId
            ? { ...i, status: STATUS.COMPLETED, error: "Refinement failed, using original analysis" }
            : i
        )
      );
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

        if (matches.length > 0) {
          setItems((prev) =>
            prev.map((i) =>
              i.id === item.id
                ? { ...i, status: STATUS.REVIEW, matches, searchSummary: searchResults.search_summary }
                : i
            )
          );
          setSelectedItemId(item.id);
        } else {
          setItems((prev) =>
            prev.map((i) =>
              i.id === item.id ? { ...i, status: STATUS.COMPLETED, matches: [] } : i
            )
          );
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
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-3 mb-1">
            <Package className="w-8 h-8 text-amber-700" />
            <h1 className="text-2xl font-bold text-amber-900">Batch Antique Identifier</h1>
          </div>
          <p className="text-amber-700 text-sm">Add multiple items, process them all at once</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          {/* Left column */}
          <div className="lg:col-span-2 space-y-4">
            {/* New Item Form */}
            <div className="bg-white rounded-xl shadow-lg p-4">
              <h2 className="font-semibold text-gray-800 mb-3">Add New Item</h2>

              <div className="flex gap-3 mb-3">
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Item name (optional)"
                  className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
                />
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                  <input
                    type="number"
                    value={newItemCost}
                    onChange={(e) => setNewItemCost(e.target.value)}
                    placeholder="Cost"
                    min="0"
                    step="0.01"
                    className="w-24 pl-7 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
                  />
                </div>
                <label className="px-4 py-2 bg-amber-100 text-amber-700 rounded-lg cursor-pointer hover:bg-amber-200 transition-colors flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Add Photos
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
                      <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden group">
                        <img src={img.preview} alt="" className="w-full h-full object-cover" />
                        <button
                          onClick={() => {
                            URL.revokeObjectURL(img.preview);
                            setNewItemImages((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                        >
                          <X className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={createItem}
                    className="w-full py-2 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Item to Queue
                  </button>
                </div>
              )}

              {newItemImages.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">
                  Upload photos to create a new item
                </p>
              )}
            </div>

            {/* Queue controls */}
            {items.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-gray-600">{items.length} items</span>
                    {pendingCount > 0 && (
                      <span className="text-amber-600">{pendingCount} pending</span>
                    )}
                    {reviewCount > 0 && (
                      <span className="text-yellow-600 font-medium">
                        {reviewCount} needs review
                      </span>
                    )}
                    {completedCount > 0 && (
                      <span className="text-green-600">{completedCount} done</span>
                    )}
                    {errorCount > 0 && (
                      <span className="text-red-600">{errorCount} failed</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {errorCount > 0 && !isProcessing && (
                      <button
                        onClick={retryFailed}
                        className="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Retry Failed
                      </button>
                    )}
                    {isProcessing ? (
                      <button
                        onClick={stopProcessing}
                        className="px-4 py-1.5 text-sm bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center gap-2"
                      >
                        <Pause className="w-4 h-4" />
                        Stop
                      </button>
                    ) : (
                      <button
                        onClick={processQueue}
                        disabled={pendingCount === 0}
                        className="px-4 py-1.5 text-sm bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        <Play className="w-4 h-4" />
                        Process All
                      </button>
                    )}
                  </div>
                </div>

                {isProcessing && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-amber-600 h-2 rounded-full transition-all duration-300"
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
              <div className="bg-white/50 rounded-xl p-8 text-center">
                <Package className="w-12 h-12 text-amber-300 mx-auto mb-3" />
                <p className="text-amber-800 font-medium">No items yet</p>
                <p className="text-amber-600 text-sm">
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
              <div className="bg-white/50 rounded-xl p-6 text-center sticky top-4">
                <Search className="w-10 h-10 text-amber-300 mx-auto mb-3" />
                <p className="text-amber-800 font-medium">No item selected</p>
                <p className="text-amber-600 text-sm">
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
