import { DesignDocument, Drawing } from "@/types";

/**
 * Function to generate and trigger real download of a Technical Blueprint PDF/SVG
 */
export function downloadTechnicalDocument(doc?: DesignDocument | null, drawing?: Drawing | null) {
  if (!doc) return;
  if (doc.file_url && (doc.file_url.startsWith("blob:") || doc.file_url.startsWith("http") || doc.file_url.startsWith("/"))) {
    const a = document.createElement("a");
    a.href = doc.file_url;
    a.download = doc.file_name || "Technical_Blueprint.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  // Generate an authentic SVG / HTML printable CAD document blob
  const svgContent = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800" style="background:#09090b; font-family: monospace;">
      <defs>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e1b4b" stroke-width="0.8" opacity="0.4"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="#09090b"/>
      <rect width="100%" height="100%" fill="url(#grid)" />
      
      <!-- Border & Margin -->
      <rect x="20" y="20" width="1160" height="760" fill="none" stroke="#8b5cf6" stroke-width="2"/>
      <rect x="25" y="25" width="1150" height="750" fill="none" stroke="#3b82f6" stroke-width="0.8" opacity="0.6"/>

      <!-- Title Block -->
      <rect x="750" y="620" width="425" height="155" fill="#121215" stroke="#8b5cf6" stroke-width="1.5"/>
      <line x1="750" y1="660" x2="1175" y2="660" stroke="#27272a" stroke-width="1"/>
      <line x1="750" y1="710" x2="1175" y2="710" stroke="#27272a" stroke-width="1"/>
      <line x1="950" y1="620" x2="950" y2="775" stroke="#27272a" stroke-width="1"/>

      <text x="760" y="645" fill="#a1a1aa" font-size="11" font-weight="bold">FORGECRAFT ENGINEERING</text>
      <text x="960" y="645" fill="#8b5cf6" font-size="13" font-weight="bold">${drawing?.drawing_number || "DWG-REF"}</text>

      <text x="760" y="680" fill="#71717a" font-size="9">CLIENT / CUSTOMER:</text>
      <text x="760" y="698" fill="#f4f4f5" font-size="11" font-weight="bold">${drawing?.customer_name || "Apex Engineering Ltd"}</text>

      <text x="960" y="680" fill="#71717a" font-size="9">REVISION / STATUS:</text>
      <text x="960" y="698" fill="#10b981" font-size="12" font-weight="bold">${doc.revision || drawing?.current_revision || "Rev A"} [APPROVED]</text>

      <text x="760" y="730" fill="#71717a" font-size="9">DWG TITLE:</text>
      <text x="760" y="748" fill="#f4f4f5" font-size="11" font-weight="bold">${doc.file_name}</text>

      <text x="960" y="730" fill="#71717a" font-size="9">ENGINEER / DATE:</text>
      <text x="960" y="748" fill="#fbbf24" font-size="10">${drawing?.assigned_to || "Marcus Vance"} • ${new Date().toISOString().split("T")[0]}</text>

      <!-- Technical Orthographic Drawing Schematic -->
      <g stroke="#38bdf8" stroke-width="1.8" fill="none">
        <rect x="120" y="220" width="460" height="200" rx="8" stroke="#38bdf8" stroke-width="2"/>
        <path d="M 120 220 C 60 220, 60 420, 120 420" stroke="#38bdf8" stroke-width="2" fill="#0284c715"/>
        <path d="M 580 220 C 640 220, 640 420, 580 420" stroke="#38bdf8" stroke-width="2" fill="#0284c715"/>
        <line x1="40" y1="320" x2="660" y2="320" stroke="#f43f5e" stroke-dasharray="10,4,2,4" stroke-width="1.2"/>
        <rect x="220" y="160" width="45" height="60" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
        <rect x="210" y="150" width="65" height="10" stroke="#a855f7" stroke-width="1.5"/>
        <text x="215" y="140" fill="#c084fc" font-size="10" stroke="none">N1 (INLET Ø150)</text>

        <rect x="420" y="160" width="45" height="60" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
        <rect x="410" y="150" width="65" height="10" stroke="#a855f7" stroke-width="1.5"/>
        <text x="415" y="140" fill="#c084fc" font-size="10" stroke="none">N2 (OUTLET Ø150)</text>

        <rect x="330" y="420" width="35" height="50" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
        <rect x="320" y="470" width="55" height="10" stroke="#a855f7" stroke-width="1.5"/>
        <text x="310" y="500" fill="#c084fc" font-size="10" stroke="none">N3 (DRAIN Ø50)</text>

        <path d="M 180 420 L 160 520 L 260 520 L 240 420 Z" stroke="#10b981" stroke-width="1.5" fill="#064e3b30"/>
        <path d="M 460 420 L 440 520 L 540 520 L 520 420 Z" stroke="#10b981" stroke-width="1.5" fill="#064e3b30"/>
      </g>

      <g stroke="#fbbf24" stroke-width="1" fill="#fbbf24">
        <line x1="120" y1="560" x2="580" y2="560"/>
        <polyline points="130,556 120,560 130,564"/>
        <polyline points="570,556 580,560 570,564"/>
        <text x="310" y="580" fill="#fbbf24" font-size="12" font-weight="bold" stroke="none">L = 4,200 mm (SHELL LENGTH)</text>
      </g>

      <g stroke="#38bdf8" stroke-width="1.8" fill="none">
        <circle cx="950" cy="320" r="100"/>
        <circle cx="950" cy="320" r="88" stroke-dasharray="4,4" stroke="#a855f7"/>
        <line x1="820" y1="320" x2="1080" y2="320" stroke="#f43f5e" stroke-dasharray="8,4,2,4" stroke-width="1"/>
        <line x1="950" y1="190" x2="950" y2="450" stroke="#f43f5e" stroke-dasharray="8,4,2,4" stroke-width="1"/>
        <text x="890" y="475" fill="#a1a1aa" font-size="11" stroke="none">SECTION A-A (FLANGE BOLT PATTERN)</text>
      </g>

      <text x="50" y="60" fill="#a855f7" font-size="13" font-weight="bold">ENGINEERING SPECIFICATIONS & NOTES:</text>
      <text x="50" y="85" fill="#e4e4e7" font-size="10">1. DESIGN CODE: ASME BOILER & PRESSURE VESSEL CODE SEC VIII DIV 1 (LATEST ED.)</text>
      <text x="50" y="105" fill="#e4e4e7" font-size="10">2. MATERIAL OF CONSTRUCTION: SHELL - SA516 GR 70, TUBES - SA249 TP304L, FLANGES - SA105</text>
      <text x="50" y="125" fill="#e4e4e7" font-size="10">3. DESIGN PRESSURE: SHELL SIDE 24.5 BAR(G) / TUBE SIDE 16.0 BAR(G) @ 250°C</text>
    </svg>
  `;

  const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = doc.file_name ? doc.file_name.replace(/\.[^/.]+$/, "") + "_Blueprint.svg" : "Engineering_Blueprint.svg";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Function to open raw document / vector CAD blueprint in a new browser tab
 */
export function openDocumentInNewTab(doc?: DesignDocument | null, drawing?: Drawing | null) {
  if (!doc) return;
  if (doc.file_url) {
    window.open(doc.file_url, "_blank");
    return;
  }

  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${doc.file_name} — ForgeCraft CAD Vault</title>
        <style>
          body { margin: 0; background: #09090b; color: #f4f4f5; font-family: monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
          .header { width: 100%; max-width: 1200px; padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #27272a; }
          .btn { background: #8b5cf6; color: white; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-weight: bold; font-family: sans-serif; }
          .btn:hover { background: #7c3aed; }
          svg { width: 100%; max-width: 1200px; height: auto; margin: 20px auto; border-radius: 12px; box-shadow: 0 0 40px rgba(0,0,0,0.8); }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h2 style="margin: 0; color: #a855f7;">${doc.file_name}</h2>
            <p style="margin: 4px 0 0; color: #a1a1aa; font-size: 12px;">Drawing: ${drawing?.drawing_number || "DWG-REF"} • ${doc.doc_type} • ${doc.revision || "Rev A"} • ForgeCraft Engineering</p>
          </div>
          <button class="btn" onclick="window.print()">🖨️ Print Blueprint</button>
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800" style="background:#09090b;">
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e1b4b" stroke-width="0.8" opacity="0.4"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="#09090b"/>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <rect x="20" y="20" width="1160" height="760" fill="none" stroke="#8b5cf6" stroke-width="2"/>
          
          <rect x="750" y="620" width="425" height="155" fill="#121215" stroke="#8b5cf6" stroke-width="1.5"/>
          <text x="760" y="645" fill="#a1a1aa" font-size="11" font-weight="bold">FORGECRAFT ENGINEERING CAD VAULT</text>
          <text x="960" y="645" fill="#8b5cf6" font-size="13" font-weight="bold">${drawing?.drawing_number || "DWG-REF"}</text>
          <text x="760" y="680" fill="#71717a" font-size="9">CLIENT / CUSTOMER:</text>
          <text x="760" y="698" fill="#f4f4f5" font-size="11" font-weight="bold">${drawing?.customer_name || "Apex Engineering Ltd"}</text>
          <text x="960" y="680" fill="#71717a" font-size="9">REVISION / STATUS:</text>
          <text x="960" y="698" fill="#10b981" font-size="12" font-weight="bold">${doc.revision || drawing?.current_revision || "Rev A"} [APPROVED]</text>
          <text x="760" y="730" fill="#71717a" font-size="9">DWG TITLE:</text>
          <text x="760" y="748" fill="#f4f4f5" font-size="11" font-weight="bold">${doc.file_name}</text>
          <text x="960" y="730" fill="#71717a" font-size="9">ENGINEER / DATE:</text>
          <text x="960" y="748" fill="#fbbf24" font-size="10">${drawing?.assigned_to || "Marcus Vance"} • ${new Date().toISOString().split("T")[0]}</text>

          <g stroke="#38bdf8" stroke-width="1.8" fill="none">
            <rect x="120" y="220" width="460" height="200" rx="8" stroke="#38bdf8" stroke-width="2"/>
            <path d="M 120 220 C 60 220, 60 420, 120 420" stroke="#38bdf8" stroke-width="2" fill="#0284c715"/>
            <path d="M 580 220 C 640 220, 640 420, 580 420" stroke="#38bdf8" stroke-width="2" fill="#0284c715"/>
            <line x1="40" y1="320" x2="660" y2="320" stroke="#f43f5e" stroke-dasharray="10,4,2,4" stroke-width="1.2"/>
            <rect x="220" y="160" width="45" height="60" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
            <rect x="210" y="150" width="65" height="10" stroke="#a855f7" stroke-width="1.5"/>
            <text x="215" y="140" fill="#c084fc" font-size="10" stroke="none">N1 (INLET Ø150)</text>
            <rect x="420" y="160" width="45" height="60" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
            <rect x="410" y="150" width="65" height="10" stroke="#a855f7" stroke-width="1.5"/>
            <text x="415" y="140" fill="#c084fc" font-size="10" stroke="none">N2 (OUTLET Ø150)</text>
            <rect x="330" y="420" width="35" height="50" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
            <rect x="320" y="470" width="55" height="10" stroke="#a855f7" stroke-width="1.5"/>
            <text x="310" y="500" fill="#c084fc" font-size="10" stroke="none">N3 (DRAIN Ø50)</text>
          </g>

          <g stroke="#fbbf24" stroke-width="1" fill="#fbbf24">
            <line x1="120" y1="560" x2="580" y2="560"/>
            <polyline points="130,556 120,560 130,564"/>
            <polyline points="570,556 580,560 570,564"/>
            <text x="310" y="580" fill="#fbbf24" font-size="12" font-weight="bold" stroke="none">L = 4,200 mm (SHELL LENGTH)</text>
          </g>

          <text x="50" y="60" fill="#a855f7" font-size="13" font-weight="bold">ENGINEERING SPECIFICATIONS & NOTES:</text>
          <text x="50" y="85" fill="#e4e4e7" font-size="10">1. DESIGN CODE: ASME BOILER & PRESSURE VESSEL CODE SEC VIII DIV 1</text>
          <text x="50" y="105" fill="#e4e4e7" font-size="10">2. MATERIAL OF CONSTRUCTION: SHELL - SA516 GR 70, TUBES - SA249 TP304L</text>
        </svg>
      </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
