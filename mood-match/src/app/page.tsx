"use client";

import { useState } from "react";
import {
  MOODS,
  getMoodById,
  blendProfiles,
  getProfileRatioPairs,
  CANNABINOID_ORDER,
  type MoodId,
  type CannabinoidProfile,
} from "@/lib/moodConfig";
import { isLegalState } from "@/lib/legalStates";
import { getDispensariesByState, getDispensaryById, type Dispensary } from "@/lib/dispensaries";
import {
  findMatchingProducts,
  formatProductPrice,
  productSearchUrl,
  type MatchedProduct,
} from "@/lib/products";

type Step = "age" | "form" | "results";

const MAX_MOODS = 3;

const THC_SLIDER_MIN = 0;
const THC_SLIDER_MAX = 25;
const THC_SLIDER_STEP = 2.5;

const PRODUCT_TYPES = ["Gummies", "Chocolate", "Mints", "Capsules", "Softgels", "Tincture"] as const;

function GlossaryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-title"
    >
      <div
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-700 bg-stone-900 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="glossary-title" className="text-xl font-semibold text-emerald-100">
            Cannabinoids & strains
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-800 hover:text-stone-300"
            aria-label="Close glossary"
          >
            ✕
          </button>
        </div>

        <section className="mb-6">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">
            Cannabinoids
          </h3>
          <dl className="space-y-4">
            <div>
              <dt className="font-medium text-amber-400">THC (Tetrahydrocannabinol)</dt>
              <dd className="mt-1 text-sm text-stone-400">
                The main psychoactive compound. Produces euphoria, relaxation, and the “high” associated with cannabis. Higher doses increase intoxication; lower doses can support mood and creativity without heavy effects.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-green-500">CBD (Cannabidiol)</dt>
              <dd className="mt-1 text-sm text-stone-400">
                Non-intoxicating. Promotes relaxation, eases anxiety, and can balance THC’s effects. Often used for calm, daytime wellness, or to soften the intensity of THC.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-purple-500">CBN (Cannabinol)</dt>
              <dd className="mt-1 text-sm text-stone-400">
                A mildly psychoactive cannabinoid known for sedating effects. Commonly used for sleep support and winding down. Works well with CBD for nighttime use.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-blue-500">CBG (Cannabigerol)</dt>
              <dd className="mt-1 text-sm text-stone-400">
                Non-intoxicating “mother cannabinoid.” Supports mental clarity, focus, and alertness. Often paired with THC for creative or productive effects without heavy sedation.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-fuchsia-500">THCv (Tetrahydrocannabivarin)</dt>
              <dd className="mt-1 text-sm text-stone-400">
                A cannabinoid that can feel energizing and clear-headed. May suppress appetite and support motivation. Associated with sativa-leaning, daytime effects.
              </dd>
            </div>
          </dl>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">
            Strain types
          </h3>
          <dl className="space-y-4">
            <div>
              <dt className="font-medium text-stone-300">Indica-leaning</dt>
              <dd className="mt-1 text-sm text-stone-400">
                High in CBD and/or CBN. Typically relaxing, body-focused, and suited for evening use. May support sleep and stress relief.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-stone-300">Sativa-leaning</dt>
              <dd className="mt-1 text-sm text-stone-400">
                Higher THC, often with CBG or THCv. Uplifting, energetic, head-focused. Suited for daytime, creativity, or socializing.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-stone-300">Hybrid / Balanced hybrid</dt>
              <dd className="mt-1 text-sm text-stone-400">
                A mix of indica and sativa traits. Balanced 1:1 THC:CBD products offer mild euphoria with reduced anxiety—good for social or versatile use.
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

export default function Home() {
  const [step, setStep] = useState<Step>("age");
  const [moods, setMoods] = useState<MoodId[]>([]);
  const [maxThcPerServing, setMaxThcPerServing] = useState(THC_SLIDER_MAX);
  const [productTypeFilter, setProductTypeFilter] = useState<string[]>([]);
  const [zip, setZip] = useState("44118");
  const [zipData, setZipData] = useState<{
    city: string;
    state: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  const handleAgeConfirm = async () => {
    if (zip.trim().length < 5) return;
    setLoading(true);
    setZipError(null);
    try {
      const res = await fetch(`/api/zip/${encodeURIComponent(zip.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setZipError(data.error ?? "Could not look up ZIP code");
        setZipData(null);
      } else {
        setZipData({ city: data.city, state: data.state });
        setZipError(null);
        setStep("form");
      }
    } catch {
      setZipError("Could not look up ZIP code");
      setZipData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = () => {
    if (moods.length > 0 && zipData) {
      setStep("results");
    }
  };

  const selectedMoods = moods
    .map((id) => getMoodById(id))
    .filter((m): m is NonNullable<typeof m> => !!m);
  const blendedProfile =
    selectedMoods.length > 0
      ? blendProfiles(selectedMoods.map((m) => m.profile))
      : undefined;
  const legal = zipData ? isLegalState(zipData.state) : false;
  const dispensaries = zipData ? getDispensariesByState(zipData.state) : [];
  const rawMatches =
    zipData && legal && blendedProfile
      ? findMatchingProducts(zipData.state, blendedProfile)
      : [];
  let filteredMatches = rawMatches;
  filteredMatches = filteredMatches.filter(
    (p) =>
      p.thcMgPerServing == null ||
      (p.thcMgPerServing >= THC_SLIDER_MIN &&
        p.thcMgPerServing <= maxThcPerServing)
  );
  if (productTypeFilter.length > 0) {
    filteredMatches = filteredMatches.filter((p) =>
      productTypeFilter.includes(p.type)
    );
  }
  const matchingProducts = filteredMatches;
  const totalMatchCount = rawMatches.length;

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <header className="mb-12 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-emerald-100 sm:text-4xl">
            MoodMatch
          </h1>
          <p className="mt-2 text-stone-400">
            Find cannabinoid profiles and nearby dispensaries for your desired mood
          </p>
        </header>

        <GlossaryModal open={glossaryOpen} onClose={() => setGlossaryOpen(false)} />

        {step === "age" && (
          <AgeGate
            zip={zip}
            setZip={setZip}
            onSubmit={handleAgeConfirm}
            isSubmitting={loading}
            zipError={zipError}
          />
        )}

        {step === "form" && zipData && (
          <Form
            moods={moods}
            setMoods={setMoods}
            zipData={zipData}
            legal={legal}
            onSubmit={handleFormSubmit}
            isSubmitting={false}
          />
        )}

        {step === "results" && (
          <Results
            selectedMoods={selectedMoods}
            blendedProfile={blendedProfile}
            zipData={zipData}
            legal={legal}
            onOpenGlossary={() => setGlossaryOpen(true)}
            dispensaries={dispensaries}
            matchingProducts={matchingProducts}
            maxThcPerServing={maxThcPerServing}
            setMaxThcPerServing={setMaxThcPerServing}
            productTypeFilter={productTypeFilter}
            setProductTypeFilter={setProductTypeFilter}
            totalMatchCount={totalMatchCount}
            rawMatches={rawMatches}
            productTypes={PRODUCT_TYPES}
            onBack={() => setStep("form")}
          />
        )}
      </div>

      <footer className="mt-16 border-t border-stone-800 px-4 py-8 text-center text-sm text-stone-500">
        <p>
          For educational purposes only. Not medical advice. 21+ only. Consume only
          where legal.
        </p>
      </footer>
    </div>
  );
}

function AgeGate({
  zip,
  setZip,
  onSubmit,
  isSubmitting,
  zipError,
}: {
  zip: string;
  setZip: (z: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  zipError: string | null;
}) {
  return (
    <div className="rounded-2xl border border-stone-700 bg-stone-900/80 p-8 shadow-xl backdrop-blur">
      <h2 className="text-xl font-semibold text-emerald-100">
        Before you continue
      </h2>
      <p className="mt-4 text-stone-300">
        You must be 21 or older to use this tool. This app is for informational
        purposes only and is not medical advice. Cannabis laws vary by state.
      </p>
      <section className="mt-6">
        <label className="mb-2 block text-sm font-medium text-stone-300">
          Your ZIP code
        </label>
        <input
          type="text"
          placeholder="e.g. 90210"
          value={zip}
          onChange={(e) =>
            setZip(e.target.value.replace(/\D/g, "").slice(0, 5))
          }
          className="w-full rounded-xl border border-stone-700 bg-stone-900 px-4 py-3 text-stone-100 placeholder:text-stone-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        {zipError && (
          <p className="mt-2 text-sm text-amber-400">{zipError}</p>
        )}
      </section>
      <button
        onClick={onSubmit}
        disabled={zip.length < 5 || isSubmitting}
        className="mt-6 w-full rounded-xl bg-emerald-600 px-6 py-3 font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Looking up…" : "I am 21 or older"}
      </button>
    </div>
  );
}

function Form({
  moods,
  setMoods,
  zipData,
  legal,
  onSubmit,
  isSubmitting,
}: {
  moods: MoodId[];
  setMoods: (m: MoodId[]) => void;
  zipData: { city: string; state: string };
  legal: boolean;
  onSubmit: () => void;
  isSubmitting?: boolean;
}) {
  const toggleMood = (id: MoodId) => {
    if (moods.includes(id)) {
      setMoods(moods.filter((m) => m !== id));
    } else if (moods.length < MAX_MOODS) {
      setMoods([...moods, id]);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-stone-700 bg-stone-900/80 p-6">
        <h2 className="mb-2 text-lg font-semibold text-emerald-100">
          Your area
        </h2>
        <p className="text-stone-300">
          {zipData.city}, {zipData.state}
        </p>
        {legal ? (
          <p className="mt-2 text-emerald-400">
            ✓ Adult-use cannabis is legal in {zipData.state}. Dispensaries may
            be available nearby.
          </p>
        ) : (
          <p className="mt-2 text-amber-400">
            Adult-use cannabis is not currently legal in {zipData.state}. Check
            local laws for medical or other options.
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-emerald-100">
          What mood are you going for?
        </h2>
        <p className="mb-4 text-sm text-stone-400">
          Select up to {MAX_MOODS} moods to blend your ideal profile
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {MOODS.map((m) => {
            const isSelected = moods.includes(m.id);
            const canSelect = isSelected || moods.length < MAX_MOODS;
            return (
              <button
                key={m.id}
                onClick={() => canSelect && toggleMood(m.id)}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-900/30 ring-1 ring-emerald-500/50"
                    : canSelect
                      ? "border-stone-700 bg-stone-900/50 hover:border-stone-600"
                      : "cursor-not-allowed border-stone-800 bg-stone-900/30 opacity-60"
                }`}
              >
                <span className="text-2xl">{m.emoji}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-stone-100">{m.label}</span>
                    {isSelected && (
                      <span className="text-xs text-emerald-400">
                        #{moods.indexOf(m.id) + 1}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-stone-400">{m.description}</div>
                </div>
              </button>
            );
          })}
        </div>
        {moods.length > 0 && (
          <p className="mt-3 text-sm text-stone-500">
            {moods.length} of {MAX_MOODS} selected
          </p>
        )}
      </section>

      <button
        onClick={onSubmit}
        disabled={moods.length === 0 || isSubmitting}
        className="w-full rounded-xl bg-emerald-600 px-6 py-3 font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Looking up…" : "Get my recommendations"}
      </button>
    </div>
  );
}

function Results({
  selectedMoods,
  blendedProfile,
  zipData,
  legal,
  dispensaries,
  matchingProducts,
  maxThcPerServing,
  setMaxThcPerServing,
  productTypeFilter,
  setProductTypeFilter,
  totalMatchCount,
  rawMatches,
  productTypes,
  onBack,
  onOpenGlossary,
}: {
  selectedMoods: Array<{ id: MoodId; label: string; emoji: string; profile: CannabinoidProfile }>;
  blendedProfile: CannabinoidProfile | undefined;
  zipData: { city: string; state: string } | null;
  legal: boolean;
  dispensaries: Dispensary[];
  matchingProducts: MatchedProduct[];
  maxThcPerServing: number;
  setMaxThcPerServing: (v: number) => void;
  productTypeFilter: string[];
  setProductTypeFilter: (v: string[]) => void;
  totalMatchCount: number;
  rawMatches: MatchedProduct[];
  productTypes: readonly string[];
  onBack: () => void;
  onOpenGlossary: () => void;
}) {
  return (
    <div className="space-y-8">
      <button
        onClick={onBack}
        className="text-sm text-stone-400 hover:text-emerald-400"
      >
        ← Back
      </button>

      {blendedProfile && selectedMoods.length > 0 && (
        <section className="rounded-2xl border border-stone-700 bg-stone-900/80 p-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-emerald-100">
              Suggested cannabinoid profile
            </h2>
            <button
              onClick={onOpenGlossary}
              className="text-sm text-stone-500 underline-offset-2 hover:text-emerald-400 hover:underline"
            >
              Glossary
            </button>
          </div>
          <p className="mb-4 text-stone-400">
            {selectedMoods.map((m) => `${m.emoji} ${m.label}`).join(" + ")}
          </p>
          <MoodCommentary moodIds={selectedMoods.map((m) => m.id)} />
          <CannabinoidChart profile={blendedProfile} />
          <div className="mt-6 rounded-lg bg-stone-800/50 p-4">
            <p className="mb-3 text-sm font-medium text-stone-300">
              What to look for at dispensaries
            </p>
            <DispensarySearchGuide
              moodIds={selectedMoods.map((m) => m.id)}
              profile={blendedProfile}
            />
          </div>
        </section>
      )}

      {legal && rawMatches.length > 0 && (
        <section className="rounded-2xl border border-stone-700 bg-stone-900/80 p-6">
          <h2 className="mb-4 text-lg font-semibold text-emerald-100">
            Products matching your profile
          </h2>

          <div className="mb-6 rounded-xl border border-stone-700 bg-stone-900/50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-medium text-stone-300">
                Filter results
              </h3>
              <button
                onClick={() => {
                  setMaxThcPerServing(THC_SLIDER_MAX);
                  setProductTypeFilter([]);
                }}
                disabled={
                  maxThcPerServing === THC_SLIDER_MAX &&
                  productTypeFilter.length === 0
                }
                className="rounded-lg border border-stone-600 bg-stone-800 px-3 py-1.5 text-sm text-stone-300 transition hover:border-stone-500 hover:text-emerald-400 disabled:cursor-default disabled:opacity-50 disabled:hover:border-stone-600 disabled:hover:text-stone-300"
              >
                Reset
              </button>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="w-full min-w-[200px] sm:max-w-xs">
                <label className="mb-2 block text-xs text-stone-500">
                  THC per serving: up to {maxThcPerServing} mg
                </label>
                <input
                  type="range"
                  min={THC_SLIDER_MIN}
                  max={THC_SLIDER_MAX}
                  step={THC_SLIDER_STEP}
                  value={maxThcPerServing}
                  onChange={(e) => setMaxThcPerServing(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-stone-700 accent-emerald-500"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs text-stone-500">
                  Product type
                </label>
                <div className="flex flex-wrap gap-3">
                  {productTypes
                    .filter((type) =>
                      rawMatches.some((p) => p.type === type)
                    )
                    .map((type) => {
                      const checked = productTypeFilter.includes(type);
                      return (
                        <label
                          key={type}
                          className="flex cursor-pointer items-center gap-2 text-sm text-stone-300"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setProductTypeFilter(
                                checked
                                  ? productTypeFilter.filter((t) => t !== type)
                                  : [...productTypeFilter, type]
                              );
                            }}
                            className="rounded border-stone-600 bg-stone-800 text-emerald-600 focus:ring-emerald-500"
                          />
                          {type}
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>

          <p className="mb-4 text-sm text-stone-400">
            Edibles from Cleveland Heights dispensaries ranked by cannabinoid match
            {maxThcPerServing !== THC_SLIDER_MAX && (
              <span className="ml-1 text-stone-500">
                · up to {maxThcPerServing} mg THC/serving
              </span>
            )}
            {productTypeFilter.length > 0 && (
              <span className="ml-1 text-stone-500">
                · {productTypeFilter.join(", ")}
              </span>
            )}
          </p>

          {matchingProducts.length === 0 ? (
            <p className="text-stone-400">
              No products match your filters. Try adjusting the max THC or product
              type filters.
            </p>
          ) : (
          <ul className="space-y-4">
            {matchingProducts.map((p, index) => {
              const searchUrl = productSearchUrl(p);
              const dispensary = getDispensaryById(p.dispensaryId);
              const showDescription = index < 5 && p.description;
              return (
                <li
                  key={p.id}
                  className="rounded-xl border border-stone-700 bg-stone-900/50 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <a
                        href={searchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-stone-100 hover:text-emerald-400 hover:underline block"
                      >
                        {p.brand} · {p.name}
                      </a>
                      <div className="text-sm text-stone-400">
                        {p.type}
                        {" · "}
                        {dispensary?.website ? (
                          <a
                            href={dispensary.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-400 hover:underline"
                          >
                            {p.dispensaryName}
                          </a>
                        ) : (
                          p.dispensaryName
                        )}
                        {(p.thcMgPerServing != null || p.price) && (
                          <span className="ml-2 text-stone-500">
                            {p.thcMgPerServing != null && (
                              <span>{p.thcMgPerServing} mg THC/{p.servingUnit ?? "serving"}</span>
                            )}
                            {p.thcMgPerServing != null && p.price && " · "}
                            {p.price && (
                              <span className="text-emerald-400">
                                {formatProductPrice(p)}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className="rounded-full bg-emerald-900/50 px-2 py-1 text-xs font-medium text-emerald-300 shrink-0"
                      title="Match score"
                    >
                      {Math.round(p.matchScore)}% match
                    </span>
                  </div>
                  <div className="mt-3 space-y-3">
                    <div>
                      {showDescription ? (
                        <p className="text-sm text-stone-300 italic">
                          {p.description}
                        </p>
                      ) : (
                        <span className="text-sm text-stone-500">—</span>
                      )}
                    </div>
                    <ProductProfileBar profile={p.profile} />
                  </div>
                  <a
                    href={searchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-sm text-emerald-400 hover:underline"
                  >
                    Search for this product →
                  </a>
                </li>
              );
            })}
          </ul>
          )}
        </section>
      )}

      {legal &&
        dispensaries.length > 0 &&
        matchingProducts.length === 0 &&
        totalMatchCount === 0 && (
          <section className="rounded-2xl border border-stone-700 bg-stone-900/80 p-6">
            <h2 className="mb-4 text-lg font-semibold text-emerald-100">
              Nearby dispensaries
            </h2>
            <p className="mb-4 text-sm text-stone-400">
              Browse these dispensary menus for edibles matching your cannabinoid
              profile.
            </p>
            <ul className="space-y-4">
            {dispensaries.map((d) => (
              <li
                key={d.id}
                className="rounded-xl border border-stone-700 bg-stone-900/50 p-4"
              >
                <a
                  href={d.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-stone-100 hover:text-emerald-400 hover:underline"
                >
                  {d.name}
                </a>
                <div className="text-sm text-stone-400">
                  {d.address}, {d.city}, {d.state} {d.zip}
                </div>
                <a
                  href={d.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block text-sm text-emerald-400 hover:underline"
                >
                  Visit website →
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {legal && dispensaries.length === 0 && (
        <section className="rounded-2xl border border-stone-700 bg-stone-900/80 p-6">
          <h2 className="mb-2 text-lg font-semibold text-emerald-100">
            Product search coming soon
          </h2>
          <p className="text-stone-400">
            MVP currently covers Cleveland Heights (OH) only. Use Weedmaps or Leafly
            to find dispensaries in {zipData?.state}.
          </p>
        </section>
      )}
    </div>
  );
}

function MoodCommentary({ moodIds }: { moodIds: MoodId[] }) {
  const commentary = getMoodCombinationCommentary(moodIds);
  if (!commentary.insight && !commentary.warning) return null;

  return (
    <div className="mb-6 space-y-3">
      {commentary.warning && (
        <div className="rounded-lg border border-amber-700/50 bg-amber-900/20 p-4">
          <p className="text-sm font-medium text-amber-200">
            Heads up: {commentary.warning}
          </p>
        </div>
      )}
      {commentary.insight && (
        <p className="text-sm text-stone-300">
          {commentary.insight}
        </p>
      )}
    </div>
  );
}

function getMoodCombinationCommentary(moodIds: MoodId[]): {
  insight?: string;
  warning?: string;
} {
  const ids = [...new Set(moodIds)];
  if (ids.length === 0) return {};

  const has = (id: MoodId) => ids.includes(id);

  // === CONTRADICTORY PAIRINGS (check first) ===
  if (has("energetic") && has("sleepy")) {
    return {
      warning:
        "Energetic + Sleepy are on opposite ends of the spectrum. THCv (energizing) and CBN (sedating) tend to pull in different directions. Consider picking one focus, or try a very low dose if you want a mild \"wind-down-with-clarity\" effect.",
      insight:
        "You might be looking for something that helps you relax without crashing—a low-THC, balanced option could bridge the gap.",
    };
  }
  if (has("energetic") && has("relaxed")) {
    return {
      warning:
        "Energetic and Relaxed can feel at odds—one suggests uplift, the other calm. The blended profile will sit in the middle.",
      insight:
        "This combo often works for \"chill but alert\"—think a gentle daytime unwind without full sedation or stimulation.",
    };
  }
  if (has("focused") && has("sleepy")) {
    return {
      warning:
        "Focused + Sleepy is a tricky mix. CBG/THCv support clarity, while CBN promotes sleep. Most products lean one way or the other.",
      insight:
        "If you need both, try a low-dose CBN product with some CBG—enough to take the edge off without knocking you out.",
    };
  }
  if (has("social") && has("sleepy")) {
    return {
      insight:
        "Social + Sleepy suits a cozy night in—mellow connection that eases toward rest. A low-dose 1:1 with some CBN can keep things gentle without nodding off too soon.",
    };
  }
  if (has("relaxed") && has("focused")) {
    return {
      insight:
        "Relaxed + Focused aims for \"calm focus\"—reduced anxiety with mental clarity. CBD and CBG/THCv can work together for mindfulness, light work, or studying without the jitters.",
    };
  }

  // === NUANCED PAIRINGS ===
  if (has("creative") && has("sleepy")) {
    return {
      insight:
        "Creative + Sleepy can work for a dreamy, introspective headspace—think journaling or low-key art before bed rather than high-output work.",
    };
  }

  // === SINGLE MOODS ===
  if (ids.length === 1) {
    const single: Record<MoodId, string> = {
      relaxed:
        "A clear, CBD-forward profile. Good for unwinding without heavy intoxication.",
      social:
        "Balanced 1:1 THC:CBD—the sweet spot for many. Mild euphoria with less anxiety.",
      creative:
        "THC with CBG supports flow and focus. Often best for activities, not couch time.",
      sleepy:
        "CBN and CBD are the go-tos for sleep. Start low and give it time to work.",
      focused:
        "CBG and THCv support alertness and clarity without the high. Great for daytime.",
      energetic:
        "THCv-dominant for a lift without heaviness. Suited for daytime use.",
    };
    return { insight: single[ids[0]!] };
  }

  // === COMPLEMENTARY PAIRINGS ===
  if (has("relaxed") && has("social")) {
    return {
      insight:
        "Relaxed + Social blends calm with a bit of buzz—good for a low-key hang or dinner where you want to feel loose but not zonked.",
    };
  }
  if (has("relaxed") && has("sleepy")) {
    return {
      insight:
        "Relaxed + Sleepy reinforces a wind-down effect. CBD and CBN together support a gentle slide into rest.",
    };
  }
  if (has("relaxed") && has("creative")) {
    return {
      insight:
        "Relaxed + Creative tones down the intensity—good for chilled-out creation like sketching, music listening, or light writing rather than high-energy output.",
    };
  }
  if (has("social") && has("creative")) {
    return {
      insight:
        "Social + Creative works well for group activities, jam sessions, or collaborative projects where you want ideas and conversation to flow.",
    };
  }
  if (has("social") && has("focused")) {
    return {
      insight:
        "Social + Focused supports deeper, more present conversation—good for one-on-ones or small groups where you want to stay sharp and engaged.",
    };
  }
  if (has("social") && has("energetic")) {
    return {
      insight:
        "Social + Energetic is ideal for parties or active hangs—THC and THCv together support an upbeat, talkative vibe without heavy sedation.",
    };
  }
  if (has("creative") && has("focused")) {
    return {
      insight:
        "Creative + Focused is a natural fit. THC, CBG, and THCv support both flow and clarity—ideal for deep work or creative sessions.",
    };
  }
  if (has("creative") && has("energetic")) {
    return {
      insight:
        "Creative + Energetic supports a high-energy creative burst—great for brainstorming, improv, or anything that benefits from lifted motivation and ideas.",
    };
  }
  if (has("focused") && has("energetic")) {
    return {
      insight:
        "Focused + Energetic combines alertness with uplift—good for productive work, exercise, or tasks that need both clarity and motivation.",
    };
  }

  // Default for triples and other combos
  return {
    insight:
      "Your blend combines different cannabinoid targets. The suggested ratio is an average—you may find one mood dominates depending on the product.",
  };
}

function getDispensaryGuide(
  moodIds: MoodId[],
  profile: CannabinoidProfile
): { strain: string; keywords: string[] } {
  const p = profile;

  // Strain: indica = CBD/CBN-heavy, sativa = THCv/CBG-heavy, hybrid = balanced
  const indicaScore = (p.CBD ?? 0) + (p.CBN ?? 0);
  const sativaScore = (p.THCv ?? 0) + (p.CBG ?? 0) + (p.THC ?? 0) * 0.5;
  let strain: string;
  if (indicaScore > 60 && sativaScore < 30) strain = "Indica-leaning";
  else if (sativaScore > 60 && indicaScore < 30) strain = "Sativa-leaning";
  else if (Math.abs((p.THC ?? 0) - (p.CBD ?? 0)) < 20 && (p.THC ?? 0) > 20)
    strain = "Balanced hybrid (1:1)";
  else strain = "Hybrid";

  const keywordSets: Record<MoodId, string[]> = {
    relaxed: ["calm", "relax", "unwind", "chill", "CBD-dominant", "2:1", "indica"],
    social: ["1:1", "balanced", "low-dose", "mild", "social", "hybrid"],
    creative: ["creative", "flow", "focus blend", "sativa", "CBG", "daytime"],
    sleepy: ["sleep", "nighttime", "CBN", "rest", "indica", "wind down"],
    focused: ["clarity", "alert", "focus", "CBG", "THCv", "non-intoxicating"],
    energetic: ["uplift", "energize", "daytime", "sativa", "THCv", "motivation"],
  };
  const allKeywords = [...new Set(moodIds.flatMap((id) => keywordSets[id] ?? []))];

  return { strain, keywords: allKeywords.slice(0, 8) };
}

function DispensarySearchGuide({
  moodIds,
  profile,
}: {
  moodIds: MoodId[];
  profile: CannabinoidProfile;
}) {
  const { strain, keywords } = getDispensaryGuide(moodIds, profile);

  return (
    <dl className="space-y-2 text-sm">
      <div>
        <dt className="font-medium text-stone-300">Strain type</dt>
        <dd className="mt-0.5 text-stone-400">{strain}</dd>
      </div>
      <div>
        <dt className="font-medium text-stone-300">Names & terms to search</dt>
        <dd className="mt-0.5 text-stone-400">
          {keywords.join(", ")}
        </dd>
      </div>
    </dl>
  );
}

const PROFILE_COLORS: Record<string, string> = {
  THC: "#f59e0b",   // amber
  CBD: "#22c55e",   // bright green
  CBN: "#9333ea",   // purple
  CBG: "#3b82f6",   // brighter blue
  THCv: "#c026d3",  // fuchsia
};

function ProductProfileBar({ profile }: { profile: CannabinoidProfile }) {
  const total = Object.values(profile).reduce((a, b) => a + b, 0);
  if (total === 0) return null;

  const entries = CANNABINOID_ORDER.filter(
    (key) => (profile[key] ?? 0) > 0
  ).map((key) => [key, profile[key]!] as [keyof CannabinoidProfile, number]);

  const colors: Record<string, string> = {
    THC: "bg-amber-500",
    CBD: "bg-green-500",
    CBN: "bg-purple-600",
    CBG: "bg-blue-500",
    THCv: "bg-fuchsia-600",
  };

  return (
    <div className="w-full">
      <div className="flex h-6 w-full overflow-hidden rounded-lg bg-stone-800">
        {entries.map(([key], i) => {
          const value = profile[key] ?? 0;
          const pct = total > 0 ? (value / total) * 100 : 0;
          return (
            <div
              key={key}
              className={`${colors[key] ?? "bg-stone-500"} ${i < entries.length - 1 ? "border-r border-black" : ""}`}
              style={{ width: `${pct}%` }}
            />
          );
        })}
      </div>
      <div className="mt-1 flex w-full">
        {entries.map(([key]) => {
          const value = profile[key] ?? 0;
          const pct = total > 0 ? (value / total) * 100 : 0;
          return (
            <div
              key={key}
              className="flex shrink-0 flex-col items-center text-center"
              style={{ width: `${pct}%` }}
            >
              <span
                className="text-xs"
                style={{ color: PROFILE_COLORS[key] ?? "#6b7280" }}
              >
                {key}: {value}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CannabinoidChart({ profile }: { profile: CannabinoidProfile }) {
  const total = Object.values(profile).reduce((a, b) => a + b, 0);
  const entries = CANNABINOID_ORDER.filter(
    (key) => (profile[key] ?? 0) > 0
  ).map((key) => [key, profile[key]!] as [keyof CannabinoidProfile, number]);
  const ratioPairs = getProfileRatioPairs(profile);

  const colors: Record<string, string> = {
    THC: "bg-amber-500",
    CBD: "bg-green-500",
    CBN: "bg-purple-600",
    CBG: "bg-blue-500",
    THCv: "bg-fuchsia-600",
  };

  return (
    <div className="space-y-3">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-lg font-medium text-emerald-100">
        {ratioPairs.length === 0 ? (
          "—"
        ) : (
          ratioPairs.map(([key, ratio], i) => (
            <span key={key} className="flex items-baseline gap-1.5">
              {i > 0 && <span className="text-stone-600">·</span>}
              <span style={{ color: PROFILE_COLORS[key] ?? "#6b7280" }}>
                {key}
              </span>
              <span className="text-stone-400">{ratio}</span>
            </span>
          ))
        )}
      </p>
      <div className="w-full">
        <div className="flex h-8 w-full overflow-hidden rounded-lg bg-stone-800">
          {entries.map(([key], i) => {
            const value = profile[key] ?? 0;
            const pct = total > 0 ? (value / total) * 100 : 0;
            return (
              <div
                key={key}
                className={`${colors[key] ?? "bg-stone-500"} ${i < entries.length - 1 ? "border-r border-black" : ""}`}
                style={{ width: `${pct}%` }}
                title={`${key}: ${value}%`}
              />
            );
          })}
        </div>
        <div className="mt-1 flex w-full">
          {entries.map(([key]) => {
            const value = profile[key] ?? 0;
            const pct = total > 0 ? (value / total) * 100 : 0;
            return (
              <div
                key={key}
                className="flex shrink-0 flex-col items-center text-center"
                style={{ width: `${pct}%` }}
              >
                <span
                  className="text-sm text-stone-500"
                  style={{ color: PROFILE_COLORS[key] ?? "#6b7280" }}
                >
                  {key}: {value}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
