import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { DRILLS, CARE, DEFAULT_APPEARANCE } from "../domain/catalog";
import { isReady, remainingMs, validName } from "../domain/game";
import type { ActivityDefinition, Appearance, CompletionReceipt, Pet } from "../domain/types";
import { useAppStore } from "./store";
import { listenForNativeResume } from "../platform/adapter";
import { ConditionMeter, PixelButton, PixelPanel, StatusBadge } from "./ui";
import {
  ABILITY_ICONS,
  ACTION_ICONS,
  APPEARANCE_SLOT_IDS,
  CHARACTER_FALLBACK,
  DECOR_ICONS,
  MATERIAL_ASSETS,
  STATE_ICONS,
  getCharacterSprite,
  normalizeLegacyAppearance,
  presentationBodyTypeId,
  resolveAppearanceComposition,
  type AppearanceResolution,
} from "./assets";
import "./styles.css";
import "./layout.css";
import { cacheAppearanceAsset, hasCachedAppearanceAsset, updateCompositionLoadState, type CompositionLoadEvent, type CompositionLoadState } from "./composition-load";

const label = (id: string) => id.replace(/^.*\./, "").split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
const reason = (value: string | null) => ({ "completion-receipt-pending": "Review this result before making changes.", "activity-active": "An activity is already in progress.", "action-busy": "Saving your last change. Actions will unlock when it finishes.", "eligibility-health": "Health is too low for this activity.", "eligibility-energy": "Energy is too low for this activity.", "save-uncertain": "The save outcome is uncertain. Retry the same action when native storage is available." })[value ?? ""] ?? value;
const ACTION_BLOCK_REASON_ID = "pet-action-block-reason";

function PixelViewport({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null); const [scale, setScale] = useState(1);
  useEffect(() => { const observer = new ResizeObserver(([entry]) => setScale(Math.max(1, Math.min(3, Math.floor(Math.min(entry.contentRect.width / 320, entry.contentRect.height / 288)))))); if (root.current) observer.observe(root.current); return () => observer.disconnect(); }, []);
  return <div className="pixel-viewport" ref={root} data-testid="pixel-viewport"><div className="pixel-shell" style={{ width: 320 * scale, height: 288 * scale }}><div className="pixel-canvas" style={{ transform: `scale(${scale})` }}>{children}</div></div></div>;
}
function AssetIcon({ src, className = "" }: { src: string; className?: string }) {
  return <img className={`asset-icon ${className}`.trim()} src={src} alt="" aria-hidden="true" />;
}

const appearanceSummary = (appearance: Appearance) => [
  appearance.bodyPresetId,
  presentationBodyTypeId(appearance.bodyTypeId),
  appearance.colorId,
  appearance.hairId,
  appearance.faceId,
  appearance.eyesId,
  appearance.lipsId,
  appearance.costumeSlots.jersey ?? "costume.jersey-none",
  appearance.costumeSlots.cap ?? "costume.cap-none",
  appearance.costumeSlots.handheld ?? "costume.handheld-none",
].map(label).join(", ");

function WholeSpritePreview({ appearance, activityKind, definitionId, result }: { appearance: Appearance; activityKind: "training" | "play" | "rest" | null; definitionId: string | null; result: boolean }) {
  const requestedSprite = getCharacterSprite({ activityKind, definitionId, result });
  const [failedSprite, setFailedSprite] = useState<string | null>(null);
  useEffect(() => setFailedSprite(null), [requestedSprite.src]);
  const usingFallback = failedSprite === requestedSprite.src;
  const sprite = usingFallback ? CHARACTER_FALLBACK : requestedSprite;
  return <figure className={`pet-preview pet-preview--action pet-preview--${sprite.frameSize}`} aria-label={`Player preview: ${appearanceSummary(appearance)}; ${requestedSprite.description}${usingFallback ? `; art fallback ${CHARACTER_FALLBACK.assetId}` : ""}`} data-sprite={sprite.assetId} data-asset-diagnostic={usingFallback ? CHARACTER_FALLBACK.assetId : undefined}>
    <img className="pet-sprite" src={sprite.src} alt="" aria-hidden="true" width={sprite.frameSize} height={sprite.frameSize} onError={() => { if (!usingFallback) setFailedSprite(requestedSprite.src); }} />
    {usingFallback && <span className="visually-hidden" role="status" aria-label={`Player art fallback: ${CHARACTER_FALLBACK.assetId}`}>Player art fallback: {CHARACTER_FALLBACK.assetId}</span>}
  </figure>;
}

function ModularPetPreview({ resolution, roomPlacement, stateDescription }: { resolution: AppearanceResolution; roomPlacement: boolean; stateDescription: string }) {
  const layers = resolution.ok ? resolution.layers : [];
  const [loadState, setLoadState] = useState<CompositionLoadState>(() => ({
    key: resolution.key,
    loadedAssetIds: new Set(layers.filter((layer) => hasCachedAppearanceAsset(layer.src)).map((layer) => layer.assetId)),
    failedAssetId: null,
  }));
  const stateMatches = loadState.key === resolution.key;
  const failedAssetId = resolution.ok ? stateMatches ? loadState.failedAssetId : null : resolution.diagnosticId;
  const ready = resolution.ok && stateMatches && !failedAssetId && loadState.loadedAssetIds.size === layers.length;
  const loading = resolution.ok && !failedAssetId && !ready;
  const semanticAppearance = resolution.ok ? appearanceSummary(resolution.appearance) : "appearance unavailable";
  const onLayerEvent = (event: CompositionLoadEvent, src?: string) => {
    if (event.type === "loaded" && src) cacheAppearanceAsset(src);
    setLoadState((state) => updateCompositionLoadState(state, event));
  };
  return <figure className={`pet-preview pet-preview--modular${roomPlacement ? " pet-preview--room" : ""}`} aria-label={`Player preview: ${semanticAppearance}; ${stateDescription}${failedAssetId ? `; art fallback ${failedAssetId}` : ""}`} aria-busy={loading || undefined} data-composition-key={resolution.key} data-render-state={ready ? "ready" : loading ? "loading" : "fallback"} data-asset-diagnostic={failedAssetId ?? undefined} data-figure-origin={roomPlacement ? "128,88" : undefined} data-frame-offset={roomPlacement ? "0,8" : undefined} data-baseline={roomPlacement ? "160,152" : undefined}>
    <div className="pet-layer-frame">
      {resolution.ok && <div className="pet-layer-stack" aria-hidden={!ready} data-ready={ready || undefined}>
        {layers.map((layer) => <img key={`${resolution.key}:${layer.assetId}`} className={`pet-layer pet-layer--${layer.slot}`} data-layer-id={layer.assetId} src={layer.src} alt="" aria-hidden="true" width={layer.width} height={layer.height} style={{ left: layer.left, top: layer.top, zIndex: layer.order }} onLoad={() => onLayerEvent({ type: "loaded", key: resolution.key, assetId: layer.assetId }, layer.src)} onError={() => onLayerEvent({ type: "failed", key: resolution.key, assetId: layer.assetId })} />)}
      </div>}
      {!ready && <img className="pet-sprite pet-sprite--fallback" src={CHARACTER_FALLBACK.src} alt="" aria-hidden="true" width="64" height="64" />}
    </div>
    {failedAssetId && <span className="visually-hidden" role="status" aria-label={`Player art fallback: ${failedAssetId}`}>Player art fallback: {failedAssetId}</span>}
  </figure>;
}

export function PetPreview({
  appearance,
  activityKind = null,
  definitionId = null,
  result = false,
  roomPlacement = false,
}: {
  appearance: Appearance;
  activityKind?: "training" | "play" | "rest" | null;
  definitionId?: string | null;
  result?: boolean;
  roomPlacement?: boolean;
}) {
  const resolution = resolveAppearanceComposition(appearance);
  const stateDescription = activityKind || result ? getCharacterSprite({ activityKind, definitionId, result }).description : "idle";
  if (!resolution.ok) return <ModularPetPreview key={resolution.key} resolution={resolution} roomPlacement={roomPlacement} stateDescription={stateDescription} />;
  if (activityKind || result) return <WholeSpritePreview appearance={resolution.appearance} activityKind={activityKind} definitionId={definitionId} result={result} />;
  return <ModularPetPreview key={resolution.key} resolution={resolution} roomPlacement={roomPlacement} stateDescription={stateDescription} />;
}
const FOCUSABLE = "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

function Modal({ title, children, actions, onClose }: { title: string; children: React.ReactNode; actions?: React.ReactNode; onClose?: () => void }) {
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const initial = dialog.current?.querySelector<HTMLElement>("[data-autofocus]") ?? dialog.current?.querySelector<HTMLElement>(FOCUSABLE);
    initial?.focus();
    return () => previousFocus?.focus();
  }, []);
  const trapFocus = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      if (onClose) { event.preventDefault(); event.stopPropagation(); onClose(); }
      return;
    }
    if (event.key !== "Tab") return;
    const controls = [...(dialog.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    if (controls.length === 0) { event.preventDefault(); return; }
    const first = controls[0]; const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  return <div className="scrim"><PixelPanel className="modal"><section ref={dialog} role="dialog" aria-modal="true" aria-label={title} onKeyDown={trapFocus}><header><h2>{title}</h2>{onClose && <PixelButton className="icon-button" variant="quiet" onClick={onClose} aria-label={`Close ${title}`}>×</PixelButton>}</header><div className="modal-content">{children}</div>{actions && <footer className="modal-actions" data-testid="modal-actions">{actions}</footer>}</section></PixelPanel></div>;
}
function Setup() {
  const createPet = useAppStore((s) => s.createPet); const busy = useAppStore((s) => s.busy); const error = useAppStore((s) => s.error); const pendingTransition = useAppStore((s) => s.pendingTransition);
  const [name, setName] = useState(""); const [step, setStep] = useState<"name" | "customize" | "review">("name"); const [appearance, setAppearance] = useState(DEFAULT_APPEARANCE); const [localError, setLocalError] = useState<string | null>(null);
  const choose = (key: keyof Appearance, value: string) => setAppearance((previous) => ({ ...previous, [key]: value }));
  const chooseCostume = (slot: string, value: string) => setAppearance((previous) => ({ ...previous, costumeSlots: { ...previous.costumeSlots, [slot]: value } }));
  const submit = async () => { const result = await createPet(name, appearance); if (result) setLocalError(reason(result) ?? "Could not create your pet."); };
  const scrollAppearance = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const region = event.currentTarget;
    if (event.key === "End") { event.preventDefault(); region.scrollTop = region.scrollHeight; }
    else if (event.key === "Home") { event.preventDefault(); region.scrollTop = 0; }
    else if (event.key === "PageDown") { event.preventDefault(); region.scrollTop += Math.max(24, region.clientHeight - 24); }
    else if (event.key === "PageUp") { event.preventDefault(); region.scrollTop -= Math.max(24, region.clientHeight - 24); }
    else if (event.key === "ArrowDown") { event.preventDefault(); region.scrollTop += 20; }
    else if (event.key === "ArrowUp") { event.preventDefault(); region.scrollTop -= 20; }
  };
  const option = (title: string, key: keyof Appearance, values: readonly string[]) => <fieldset><legend>{title}</legend><div className="option-grid">{values.map((value) => <PixelButton key={value} aria-pressed={appearance[key] === value} selected={appearance[key] === value} onClick={() => choose(key, value)}>{label(value)}</PixelButton>)}</div></fieldset>;
  return <section className="setup screen"><h1>KBGOCHI PETS</h1><p className="eyebrow">First player setup · {step === "name" ? "1" : "2"}/2</p><div className="setup-main"><PetPreview appearance={appearance} />
    {step === "name" && <div className="setup-panel"><label htmlFor="pet-name">What is your player&apos;s name?</label><input id="pet-name" autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="Name your pet" /><p className={name && !validName(name) ? "error" : "hint"}>{name && !validName(name) ? "Use 1–20 letters or numbers; spaces, hyphens, and apostrophes may appear once between words." : "This name stays on your device."}</p><PixelButton variant="primary" disabled={!validName(name)} onClick={() => setStep("customize")}>Continue</PixelButton></div>}
    {step === "customize" && <div className="customize-panel">
      <div className="customize-scroll" role="region" tabIndex={0} aria-label="Appearance options" onKeyDown={scrollAppearance}>
        {option("Body preset", "bodyPresetId", APPEARANCE_SLOT_IDS.bodyPresetId)}
        {option("Color", "colorId", APPEARANCE_SLOT_IDS.colorId)}
        {option("Hair", "hairId", APPEARANCE_SLOT_IDS.hairId)}
        {option("Face", "faceId", APPEARANCE_SLOT_IDS.faceId)}
        {option("Eyes", "eyesId", APPEARANCE_SLOT_IDS.eyesId)}
        {option("Lips", "lipsId", APPEARANCE_SLOT_IDS.lipsId)}
        <fieldset><legend>Costume</legend><div className="option-grid">
          {APPEARANCE_SLOT_IDS.costumeSlots.jersey.map((value) => <PixelButton key={value} selected={appearance.costumeSlots.jersey === value} aria-pressed={appearance.costumeSlots.jersey === value} onClick={() => chooseCostume("jersey", value)}>{label(value)}</PixelButton>)}
          {APPEARANCE_SLOT_IDS.costumeSlots.cap.map((value) => <PixelButton key={value} selected={appearance.costumeSlots.cap === value} aria-pressed={appearance.costumeSlots.cap === value} onClick={() => chooseCostume("cap", value)}>{label(value)}</PixelButton>)}
          {APPEARANCE_SLOT_IDS.costumeSlots.handheld.map((value) => <PixelButton key={value} selected={appearance.costumeSlots.handheld === value} aria-pressed={appearance.costumeSlots.handheld === value} onClick={() => chooseCostume("handheld", value)}>{label(value)}</PixelButton>)}
        </div></fieldset>
      </div>
      <div className="actions"><PixelButton onClick={() => setStep("name")}>Back</PixelButton><PixelButton variant="primary" onClick={() => setStep("review")}>Review</PixelButton></div>
    </div>}
    {step === "review" && <div className="setup-panel"><h2>Meet {name.normalize("NFC").trim()}</h2><p>Body: {label(appearance.bodyPresetId)} · {label(presentationBodyTypeId(appearance.bodyTypeId))} · {label(appearance.colorId)}</p><p>Style: {label(appearance.hairId)}, {label(appearance.faceId)}, {label(appearance.eyesId)}, {label(appearance.lipsId)}</p><p>Costume: {label(appearance.costumeSlots.jersey ?? "none")} · {label(appearance.costumeSlots.cap ?? "none")} · {label(appearance.costumeSlots.handheld ?? "none")}</p><p className="hint">Your choices are saved only after you create your pet.</p><div className="actions"><PixelButton onClick={() => setStep("customize")}>Edit</PixelButton><PixelButton variant="primary" disabled={busy} onClick={submit}>{busy ? "Creating your pet…" : pendingTransition ? "Retry create pet" : "Create pet"}</PixelButton></div>{(localError || error) && <p role="alert" className="error">{localError ?? error}</p>}</div>}
  </div></section>;
}
function AbilityDetails({ pet }: { pet: Pet }) { return <div className="ability-columns"><div><h3>Pitching</h3>{Object.entries(pet.abilities.pitching).map(([key, value]) => <p key={key}><span>{label(key)}</span><b>{value}</b></p>)}</div><div><h3>Position player</h3>{Object.entries(pet.abilities.positionPlayer).map(([key, value]) => <p key={key}><span>{label(key)}</span><b>{value}</b></p>)}</div></div>; }
function AbilityModal({ pet, onClose }: { pet: Pet; onClose: () => void }) { return <Modal title="Ability details" onClose={onClose} actions={<PixelButton data-autofocus variant="primary" onClick={onClose}>Done</PixelButton>}><AbilityDetails pet={pet} /></Modal>; }
function TrainingModal({ onClose }: { onClose: () => void }) {
  const start = useAppStore((s) => s.start); const snapshot = useAppStore((s) => s.snapshot); const busy = useAppStore((s) => s.busy); const pendingTransition = useAppStore((s) => s.pendingTransition); const [selected, setSelected] = useState<ActivityDefinition | null>(null); const [message, setMessage] = useState<string | null>(null);
  const pending = snapshot?.game.completionReceipts.some((receipt) => !receipt.acknowledgedAt); const pet = snapshot?.game.pet;
  const select = (definition: ActivityDefinition) => { if (!pet) return; const condition = definition.minConditions.energy && pet.conditions.energy < definition.minConditions.energy ? "eligibility-energy" : definition.minConditions.health && pet.conditions.health < definition.minConditions.health ? "eligibility-health" : null; setMessage(condition ? reason(condition) ?? null : null); setSelected(definition); };
  const launch = async () => { if (!selected) return; const failure = await start(selected); if (failure) setMessage(reason(failure) ?? failure); else onClose(); };
  const actions = <><PixelButton onClick={onClose}>Cancel</PixelButton><PixelButton variant="primary" disabled={!selected || pending || busy} onClick={launch}>{pendingTransition ? "Retry start" : "Start activity"}</PixelButton></>;
  return <Modal title="Training" onClose={onClose} actions={actions}><p>Choose a timed, select-and-observe drill.</p><div className="catalog">{DRILLS.map((definition) => <PixelButton key={definition.id} className="catalog-row" selected={selected?.id === definition.id} aria-pressed={selected?.id === definition.id} onClick={() => select(definition)}><span><b>{definition.title}</b><small>{definition.category} · {definition.description}</small></span><em>Details</em></PixelButton>)}</div>{selected && <div className="detail"><h3>{selected.title}</h3><p>{selected.description}</p><p className="prototype">Prototype values · {(selected.durationMs / 1000).toFixed(0)} seconds</p></div>}{pending && <p className="error">Review this result before making changes.</p>}{message && <p role="alert" className="error">{message}</p>}</Modal>;
}
function CostumeModal({ onClose }: { onClose: () => void }) {
  const snapshot = useAppStore((s) => s.snapshot); const save = useAppStore((s) => s.updateAppearance); const busy = useAppStore((s) => s.busy); const pendingTransition = useAppStore((s) => s.pendingTransition); const [appearance, setAppearance] = useState(normalizeLegacyAppearance(snapshot!.game.pet!.appearance)); const [message, setMessage] = useState<string | null>(null); const pending = snapshot!.game.completionReceipts.some((receipt) => !receipt.acknowledgedAt);
  const options = (slot: string, items: string[]) => <fieldset><legend>{label(slot)}</legend><div className="option-grid">{items.map((item) => <PixelButton key={item} selected={appearance.costumeSlots[slot] === item} aria-pressed={appearance.costumeSlots[slot] === item} disabled={pending} onClick={() => setAppearance({ ...appearance, costumeSlots: { ...appearance.costumeSlots, [slot]: item } })}>{label(item)}</PixelButton>)}</div></fieldset>;
  const submit = async () => { const failure = await save(appearance); if (failure) setMessage(reason(failure) ?? failure); else onClose(); };
  const actions = <><PixelButton onClick={onClose}>Discard draft</PixelButton><PixelButton variant="primary" disabled={pending || busy} onClick={submit}>{pendingTransition ? "Retry save" : "Save appearance"}</PixelButton></>;
  return <Modal title="Costume" onClose={onClose} actions={actions}><p>Appearance only — no stat effect.</p><div className="costume-body"><PetPreview appearance={appearance} /> <div>{options("jersey", [...APPEARANCE_SLOT_IDS.costumeSlots.jersey])}{options("cap", [...APPEARANCE_SLOT_IDS.costumeSlots.cap])}{options("handheld", [...APPEARANCE_SLOT_IDS.costumeSlots.handheld])}</div></div>{snapshot!.game.activeActivity && <p className="hint">Current activity is preserved on save.</p>}{(pending || message) && <p className="error">{message ?? "Review this result before making changes."}</p>}</Modal>;
}
function ReceiptModal({ receipt, pet }: { receipt: CompletionReceipt; pet: Pet }) { const acknowledge = useAppStore((s) => s.acknowledge); const busy = useAppStore((s) => s.busy); const error = useAppStore((s) => s.error); const [localError, setLocalError] = useState<string | null>(null); const [showAbilities, setShowAbilities] = useState(false); const commit = async () => { const failure = await acknowledge(receipt.activityId); if (failure) setLocalError(reason(failure) ?? failure); };
  const deltas = [...Object.entries(receipt.outcome.appliedAbilityDeltas), ...Object.entries(receipt.outcome.appliedConditionDeltas)]; const actions = <><PixelButton onClick={() => setShowAbilities((shown) => !shown)}>{showAbilities ? "Hide abilities" : "View abilities"}</PixelButton><PixelButton data-autofocus variant="primary" disabled={busy} onClick={commit}>{busy ? "Saving…" : "Continue"}</PixelButton></>; return <Modal title="Result ready" actions={actions}><div className="result-summary"><PetPreview appearance={pet.appearance} result /><div><StatusBadge tone="result"><AssetIcon src={STATE_ICONS.resultReady} className="status-icon" />Result ready</StatusBadge><h3>{label(receipt.definitionId)} complete</h3><p>Applied changes</p><ul className="result-list">{deltas.map(([key, value]) => <li key={key}>{label(key)} <b>{value! > 0 ? "+" : ""}{value}</b>{receipt.outcome.cappedKeys.includes(key as never) && <em>Capped</em>}</li>)}</ul></div></div><p id={ACTION_BLOCK_REASON_ID} className="hint action-block-reason action-block-reason--result" tabIndex={0}>{reason("completion-receipt-pending")}</p>{showAbilities && <AbilityDetails pet={pet} />}{(localError || error) && <p role="alert" className="error">{localError ?? error}</p>}</Modal>; }
function Room() {
  const snapshot = useAppStore((s) => s.snapshot)!; const eat = useAppStore((s) => s.eat); const resolve = useAppStore((s) => s.resolve); const busy = useAppStore((s) => s.busy); const pendingTransition = useAppStore((s) => s.pendingTransition); const recoveredNotice = useAppStore((s) => s.recoveredNotice); const [modal, setModal] = useState<"train" | "costume" | "ability" | null>(null); const [, setTick] = useState(0); const [notice, setNotice] = useState<string | null>(null); const pet = snapshot.game.pet!; const pending = snapshot.game.completionReceipts.filter((receipt) => !receipt.acknowledgedAt).sort((a, b) => a.resolvedAt.localeCompare(b.resolvedAt) || a.activityId.localeCompare(b.activityId))[0]; const active = snapshot.game.activeActivity;
  useEffect(() => { const timer = window.setInterval(() => setTick((value) => value + 1), 500); return () => window.clearInterval(timer); }, []);
  const ready = isReady(snapshot, new Date()); const mutationBlock = pending ? "completion-receipt-pending" : null; const activityBlock = active ? "activity-active" : null; const busyBlock = busy ? "action-busy" : null;
  const immediateEat = async () => { const failure = await eat(); setNotice(failure ? reason(failure) ?? failure : "Care updated"); };
  const beginCare = async (definition: ActivityDefinition) => { const failure = await useAppStore.getState().start(definition); setNotice(failure ? reason(failure) ?? failure : null); };
  const activeText = active ? `${label(active.definitionId)} · ${Math.ceil(remainingMs(snapshot, new Date()) / 1000)}s` : "Choose an activity.";
  const standardReason = reason(mutationBlock ?? activityBlock ?? busyBlock) ?? undefined;
  const costumeReason = reason(mutationBlock ?? busyBlock) ?? undefined;
  const standardBlocked = Boolean(mutationBlock || activityBlock) || busy;
  const costumeBlocked = Boolean(mutationBlock) || busy;
  const visibleBlockReason = standardReason ?? costumeReason;
  const statusText = notice ?? recoveredNotice ?? (pendingTransition ? "Save response pending. Retry the same action." : null);
  const roomMaterials = {
    "--wall-tile": `url(${MATERIAL_ASSETS.woodWall})`,
    "--floor-tile": `url(${MATERIAL_ASSETS.woodFloor})`,
    "--rug-tile": `url(${MATERIAL_ASSETS.grassRug})`,
    "--locker-tile": `url(${MATERIAL_ASSETS.lockerMetal})`,
    "--dark-wood-tile": `url(${MATERIAL_ASSETS.darkWood})`,
    "--paper-tile": `url(${MATERIAL_ASSETS.creamPaper})`,
  } as CSSProperties;
  const activityIcon = ready ? STATE_ICONS.resultReady : active ? STATE_ICONS.activeClock : null;
  return <section className="room screen">
    <div className="room-surface" data-testid="room-surface" data-material="cream-paper" style={roomMaterials} inert={Boolean(modal || pending)} aria-hidden={modal || pending ? true : undefined}>
      <nav className="action-rail" aria-label="Pet actions">
        <PixelButton data-testid="action-train" disabled={standardBlocked} aria-describedby={standardBlocked ? ACTION_BLOCK_REASON_ID : undefined} title={standardReason} onClick={() => setModal("train")}><AssetIcon src={ACTION_ICONS.train} /> <span>Train</span></PixelButton>
        <PixelButton disabled={standardBlocked} aria-describedby={standardBlocked ? ACTION_BLOCK_REASON_ID : undefined} title={standardReason} onClick={immediateEat}><AssetIcon src={ACTION_ICONS.eat} /> <span>Eat</span></PixelButton>
        <PixelButton disabled={standardBlocked} aria-describedby={standardBlocked ? ACTION_BLOCK_REASON_ID : undefined} title={standardReason} onClick={() => beginCare(CARE.play)}><AssetIcon src={ACTION_ICONS.play} /> <span>Play</span></PixelButton>
        <PixelButton disabled={standardBlocked} aria-describedby={standardBlocked ? ACTION_BLOCK_REASON_ID : undefined} title={standardReason} onClick={() => beginCare(CARE.rest)}><AssetIcon src={ACTION_ICONS.rest} /> <span>Rest</span></PixelButton>
        <PixelButton disabled={costumeBlocked} aria-describedby={costumeBlocked ? ACTION_BLOCK_REASON_ID : undefined} title={costumeReason} onClick={() => setModal("costume")}><AssetIcon src={ACTION_ICONS.costume} /> <span>Costume</span></PixelButton>
      </nav>
      <div className="clubhouse" data-material="wood-wall wood-floor">
        <div className="window" aria-hidden="true"><span /></div>
        <div className="rug" data-material="grass-rug" aria-hidden="true" />
        <div className="decor decor--pennant" aria-hidden="true"><AssetIcon src={DECOR_ICONS.pennant} /></div>
        <div className="decor decor--lineup" aria-hidden="true"><AssetIcon src={DECOR_ICONS.lineupClipboard} /></div>
        <div className="decor-locker" data-material="locker-metal" aria-hidden="true" />
        <div className="decor decor--duffel" aria-hidden="true"><AssetIcon src={DECOR_ICONS.duffel} /></div>
        <div className="decor decor--cap" aria-hidden="true"><AssetIcon src={DECOR_ICONS.cap} /></div>
        <div className="bat-rack" aria-hidden="true"><AssetIcon src={DECOR_ICONS.bat} /><AssetIcon src={DECOR_ICONS.bat} /><AssetIcon src={DECOR_ICONS.bat} /></div>
        <div className="shelf" data-material="dark-wood" aria-hidden="true"><AssetIcon src={DECOR_ICONS.trophy} /><AssetIcon src={DECOR_ICONS.plant} /><AssetIcon src={DECOR_ICONS.baseball} /><AssetIcon src={DECOR_ICONS.glove} /></div>
        <span className="player-name">{pet.name}</span>
        {!pending && visibleBlockReason && <span id={ACTION_BLOCK_REASON_ID} className="activity-lock-note action-block-reason" role="status" aria-live="polite" tabIndex={0}>{visibleBlockReason}</span>}
        <PetPreview appearance={pet.appearance} activityKind={active?.kind ?? null} definitionId={active?.definitionId ?? null} roomPlacement />
      </div>
      <div className="activity-strip">
        <StatusBadge tone={ready || active ? "active" : "neutral"}>{activityIcon && <AssetIcon src={activityIcon} className="status-icon" />}{ready ? "Ready" : active ? "Active" : "Idle"}</StatusBadge>
        <span className="activity-copy" role="status" aria-live="polite">{statusText ?? activeText}</span>
        {ready && <PixelButton variant="primary" tiny disabled={busy} onClick={() => resolve().then((failure) => setNotice(failure ? reason(failure) ?? failure : null))}>Resolve</PixelButton>}
      </div>
      <footer className="room-footer" data-testid="room-footer">
        <div className="conditions">
          <ConditionMeter name="health" value={pet.conditions.health} />
          <ConditionMeter name="mood" value={pet.conditions.mood} />
          <ConditionMeter name="energy" value={pet.conditions.energy} />
        </div>
        <div className="ability-actions">
          <PixelButton className="ability-button ability-button--pitching" onClick={() => setModal("ability")}><AssetIcon src={ABILITY_ICONS.pitching} /> <span>Pitching · 5 stats</span></PixelButton>
          <PixelButton className="ability-button ability-button--position" onClick={() => setModal("ability")}><AssetIcon src={ABILITY_ICONS.position} /> <span>Position · 5 stats</span></PixelButton>
        </div>
      </footer>
    </div>
    {modal === "train" && <TrainingModal onClose={() => setModal(null)} />}{modal === "costume" && <CostumeModal onClose={() => setModal(null)} />}{modal === "ability" && <AbilityModal pet={pet} onClose={() => setModal(null)} />}{pending && <ReceiptModal receipt={pending} pet={pet} />}
  </section>;
}
function Recovery() { const reset = useAppStore((s) => s.reset); const bootstrap = useAppStore((s) => s.bootstrap); const refreshRecovery = useAppStore((s) => s.refreshRecovery); const recovery = useAppStore((s) => s.recovery); const snapshot = useAppStore((s) => s.snapshot); const error = useAppStore((s) => s.error); const busy = useAppStore((s) => s.busy); if (!recovery) return null; const uncertain = recovery.tag === "uncertainImmediate"; const copy = recovery.tag === "corrupt" ? ["Save needs attention", "Your pet was not changed. You may retry, or explicitly reset this corrupt local save."] : recovery.tag === "incompatibleNewer" ? ["Save needs an upgrade", "This save was made by a newer app. Keep it untouched and upgrade the app before reopening."] : recovery.tag === "ioError" ? ["Local save unavailable", "We could not safely access this save. Retry when local storage is available."] : recovery.tag === "uncertainImmediate" ? ["Save outcome is uncertain", `The ${recovery.action === "eat" ? "Eat" : "Costume"} request may already be saved. No mutation will be replayed or accepted in this session.`] : recovery.mode === "readOnly" ? ["Save opened read-only", "Another app instance owns this save. Close it, then retry here."] : ["Save unavailable", "This app cannot safely own the local save right now."]; return <section className="recovery screen"><AssetIcon src={uncertain ? STATE_ICONS.warning : STATE_ICONS.recovery} className="recovery-icon" /><StatusBadge tone="error">Recovery</StatusBadge><h1>{copy[0]}</h1><p>{copy[1]}</p>{uncertain && snapshot && <p className="hint">Authoritative save revision: {snapshot.revision}</p>}<p className="hint">Diagnostic: {error ?? recovery.messageId}</p><div className="actions">{uncertain ? <><PixelButton disabled={busy} onClick={() => void refreshRecovery()}>{busy ? "Checking…" : "Reload save status"}</PixelButton><PixelButton onClick={() => window.close()}>Exit</PixelButton></> : recovery.tag !== "incompatibleNewer" && <PixelButton variant="primary" onClick={() => void bootstrap()}>Retry</PixelButton>}{recovery.tag === "corrupt" && <PixelButton variant="danger" onClick={() => { if (window.confirm("Reset the local prototype save? This cannot be undone.")) void reset(); }}>Reset save…</PixelButton>}</div></section>; }
export function App() { const view = useAppStore((s) => s.view); const bootstrap = useAppStore((s) => s.bootstrap); useEffect(() => { void bootstrap(); return listenForNativeResume(() => { void useAppStore.getState().bootstrap(); }); }, [bootstrap]); return <PixelViewport>{view === "booting" ? <section className="loading screen">Loading local pet…</section> : view === "setup" ? <Setup /> : view === "room" ? <Room /> : <Recovery />}</PixelViewport>; }
