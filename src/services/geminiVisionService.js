// Real Gemini 2.5 Flash Vision API + Master Prompt QC Inspection (strictly zero fake scan results).

const GEMINI_VISION_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

/**
 * Master Prompt builder for TrackGraph QA/QC & Contamination Analysis.
 * @param {{
 *   mode: "vision" | "corridor",
 *   produceName: string,
 *   originCity?: string,
 *   destinationHub?: string,
 *   ambientTempC?: number,
 *   cargoTempC?: number,
 *   humidity?: number,
 *   truckType?: string,
 *   riskScore?: number,
 *   gpsOff?: boolean,
 *   notes?: string,
 * }} ctx
 */
export function buildMasterQcPrompt(ctx) {
  const header = [
    "You are the TrackGraph Master QA/QC & Food Contamination Prevention Auditor for Pan-India to Tamil Nadu produce corridors.",
    "Standards: FSSAI cold-chain hygiene, ethylene & pathogen cross-contamination prevention, and strict buyer claim verification.",
    ctx.produceName ? `Expected Cargo Context: ${ctx.produceName}.` : "",
    ctx.originCity && ctx.destinationHub
      ? `Corridor: ${ctx.originCity} -> ${ctx.destinationHub} (Tamil Nadu).`
      : "",
    ctx.truckType ? `Vehicle Class: ${ctx.truckType}.` : "",
    ctx.ambientTempC !== undefined
      ? `Ambient: ${ctx.ambientTempC}°C | Est. Cargo: ${ctx.cargoTempC ?? "N/A"}°C | Humidity: ${ctx.humidity ?? "N/A"}% | Digital Twin Risk: ${ctx.riskScore ?? 0}%.`
      : "",
    ctx.gpsOff
      ? "ALERT: GPS signal Dark-Gap active (>20 min). Factor in unauthorized stop / adulteration risk."
      : "",
    ctx.notes ? `Operator Notes: ${ctx.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (ctx.mode === "vision") {
    return `${header}

TASK: Carefully inspect the attached real camera photograph.
1. First determine whether the photo actually shows a real fruit, vegetable, grain, spice, or food produce item ("isFoodProduce": true/false). If it shows a wall, laptop, person, empty background, or non-food object, set "isFoodProduce": false.
2. If "isFoodProduce" is true, evaluate freshnessPercent (0-100), moistureContentPercent (0-100), contaminationRiskPercent (0-100), surfaceCondition, defectsDetected (array of short strings), qaScore (0-100), qcVerdict ("QC PASSED — SAFE" | "WASH & INSPECT" | "CONTAMINATED — REJECT"), safeConsumptionWindow, storageRecommendation, and detailedExplanation.

Reply strictly as valid JSON matching this schema:
{
  "isFoodProduce": true,
  "detectedItem": "string",
  "freshnessPercent": 92,
  "moistureContentPercent": 84,
  "contaminationRiskPercent": 6,
  "surfaceCondition": "string",
  "defectsDetected": [],
  "qaScore": 94,
  "qcVerdict": "QC PASSED — SAFE",
  "safeConsumptionWindow": "string",
  "storageRecommendation": "string",
  "detailedExplanation": "string"
}`;
  }

  return `${header}

TASK: Perform a rapid contamination prevention & shelf-life audit for this active shipment.
Reply ONLY as valid JSON:
{"verdict":"SAFE TO PROCEED"|"CAUTION — INSPECT AT TN CHECKPOINT"|"CRITICAL — REROUTE TO COLD HUB","qcScore":0-100,"hazards":["short hazard bullet"],"actionPlan":"concise 2-sentence operational directive for driver & TN receiving hub"}`;
}

/**
 * @typedef {{
 *   isFoodProduce: boolean,
 *   detectedItem: string,
 *   freshnessPercent: number,
 *   moistureContentPercent: number,
 *   contaminationRiskPercent: number,
 *   surfaceCondition: string,
 *   defectsDetected: string[],
 *   qaScore: number,
 *   qcVerdict: "QC PASSED — SAFE" | "WASH & INSPECT" | "CONTAMINATED — REJECT",
 *   safeConsumptionWindow: string,
 *   storageRecommendation: string,
 *   detailedExplanation: string,
 *   analyzedAt: number
 * }} GeminiProduceReport
 */

/**
 * Sends a real captured JPEG frame (DataURL) to Gemini 2.5 Flash Vision API.
 * Never fabricates fake scan results on missing keys or API failures.
 * @param {string} dataUrl
 * @param {{ produceName?: string, originCity?: string, destinationHub?: string }} [ctx]
 * @returns {Promise<{ ok: true, report: GeminiProduceReport, previewUrl: string } | { ok: false, error: string }>}
 */
export async function analyzeProduceWithGemini(dataUrl, ctx = {}) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      error:
        "VITE_GEMINI_API_KEY is missing. Add a valid Gemini API key in .env.local to analyze real produce photos.",
    };
  }

  const base64 = dataUrl.split(",")[1];
  if (!base64) {
    return { ok: false, error: "Captured camera frame is empty. Please retake the photo." };
  }

  const prompt = buildMasterQcPrompt({
    mode: "vision",
    produceName: ctx.produceName ?? "",
    ...(ctx.originCity !== undefined ? { originCity: ctx.originCity } : {}),
    ...(ctx.destinationHub !== undefined ? { destinationHub: ctx.destinationHub } : {}),
  });

  try {
    const res = await fetch(`${GEMINI_VISION_URL}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }, { inline_data: { mime_type: "image/jpeg", data: base64 } }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
    });

    const bodyText = await res.text();
    let json = null;
    try {
      json = JSON.parse(bodyText);
    } catch {
      json = null;
    }

    if (!res.ok) {
      const apiErr = json?.error?.message ?? `Gemini API error (HTTP ${res.status})`;
      return { ok: false, error: apiErr };
    }

    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) {
      return {
        ok: false,
        error: "Gemini returned an unreadable response format. Please tap Retake and try again.",
      };
    }

    const parsed = JSON.parse(match[0]);
    const isFood = Boolean(parsed.isFoodProduce);
    const freshness = Math.max(0, Math.min(100, Math.round(Number(parsed.freshnessPercent ?? 0))));
    const moisture = Math.max(
      0,
      Math.min(100, Math.round(Number(parsed.moistureContentPercent ?? 0))),
    );
    const risk = Math.max(
      0,
      Math.min(100, Math.round(Number(parsed.contaminationRiskPercent ?? 0))),
    );
    const qaScore = Math.max(0, Math.min(100, Math.round(Number(parsed.qaScore ?? freshness))));

    /** @type {"QC PASSED — SAFE" | "WASH & INSPECT" | "CONTAMINATED — REJECT"} */
    const verdict =
      parsed.qcVerdict === "CONTAMINATED — REJECT" ||
      parsed.qcVerdict === "WASH & INSPECT" ||
      parsed.qcVerdict === "QC PASSED — SAFE"
        ? parsed.qcVerdict
        : risk >= 65
          ? "CONTAMINATED — REJECT"
          : risk >= 30
            ? "WASH & INSPECT"
            : "QC PASSED — SAFE";

    return {
      ok: true,
      previewUrl: dataUrl,
      report: {
        isFoodProduce: isFood,
        detectedItem: String(parsed.detectedItem ?? "Unknown"),
        freshnessPercent: freshness,
        moistureContentPercent: moisture,
        contaminationRiskPercent: risk,
        surfaceCondition: String(parsed.surfaceCondition ?? ""),
        defectsDetected: Array.isArray(parsed.defectsDetected)
          ? parsed.defectsDetected.map(String)
          : [],
        qaScore,
        qcVerdict: verdict,
        safeConsumptionWindow: String(parsed.safeConsumptionWindow ?? "Inspect at hub"),
        storageRecommendation: String(
          parsed.storageRecommendation ?? "Maintain cold-chain limits.",
        ),
        detailedExplanation: String(parsed.detailedExplanation ?? ""),
        analyzedAt: Date.now(),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Network error contacting Gemini Vision: ${err.message}`
          : "Failed to contact Gemini Vision API.",
    };
  }
}

/**
 * Runs the Gemini Master Prompt corridor & contamination audit on live shipment telemetry.
 * @param {{
 *   produceName: string,
 *   originCity: string,
 *   destinationHub: string,
 *   ambientTempC: number,
 *   cargoTempC: number,
 *   humidity: number,
 *   truckType: string,
 *   riskScore: number,
 *   gpsOff: boolean,
 * }} input
 */
export async function analyzeCorridorWithMasterPrompt(input) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
  if (apiKey) {
    try {
      const prompt = buildMasterQcPrompt({ mode: "corridor", ...input });
      const res = await fetch(`${GEMINI_VISION_URL}?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          return {
            verdict: String(parsed.verdict ?? "SAFE TO PROCEED"),
            qcScore: Number(parsed.qcScore ?? 92),
            hazards: Array.isArray(parsed.hazards) ? parsed.hazards.map(String) : [],
            actionPlan: String(parsed.actionPlan ?? "Continue cold-chain monitoring."),
            source: "Gemini 2.5 Flash Master Prompt",
            analyzedAt: Date.now(),
          };
        }
      }
    } catch {
      // Fallback below for corridor telemetry summary
    }
  }

  const highRisk = input.riskScore > 60 || input.gpsOff;
  const caution = input.riskScore >= 32;
  return {
    verdict: highRisk
      ? "CRITICAL — REROUTE TO COLD HUB"
      : caution
        ? "CAUTION — INSPECT AT TN CHECKPOINT"
        : "SAFE TO PROCEED",
    qcScore: Math.max(40, Math.round(100 - input.riskScore * 0.7 - (input.gpsOff ? 15 : 0))),
    hazards: [
      input.gpsOff
        ? "GPS Dark-Gap active — verify physical NFC seal immediately."
        : "Continuous corridor signal locked.",
      input.riskScore > 60
        ? `Estimated cargo core ${input.cargoTempC}°C exceeds safe threshold.`
        : `Cargo core ${input.cargoTempC}°C within corridor bounds (${input.truckType}).`,
    ],
    actionPlan: highRisk
      ? `Divert ${input.originCity} -> ${input.destinationHub} load to the nearest Tamil Nadu Cold Hub and run NFC + Live Camera QC check.`
      : `Maintain ${input.truckType} cooling and log arrival NFC tap at ${input.destinationHub}.`,
    source: "Thermal Digital Twin Fallback",
    analyzedAt: Date.now(),
  };
}
