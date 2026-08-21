import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { ConditionKey } from "../domain/types";
import "./design-system.css";

type ButtonVariant = "default" | "primary" | "danger" | "quiet";

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  variant?: ButtonVariant;
  tiny?: boolean;
}

export function PixelButton({
  className = "",
  selected = false,
  variant = "default",
  tiny = false,
  type = "button",
  ...props
}: PixelButtonProps) {
  const classes = [
    "pixel-button",
    variant !== "default" ? `pixel-button--${variant}` : "",
    tiny ? "pixel-button--tiny" : "",
    className,
  ].filter(Boolean).join(" ");

  return <button {...props} type={type} className={classes} data-selected={selected || undefined} />;
}

export function PixelPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`pixel-panel ${className}`.trim()}>{children}</div>;
}

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "active" | "result" | "error";
}) {
  return <span className="status-badge" data-tone={tone}>{children}</span>;
}

const CONDITION_ICON: Record<ConditionKey, string> = {
  health: "♥",
  mood: "★",
  energy: "ϟ",
};

export function ConditionMeter({ name, value }: { name: ConditionKey; value: number }) {
  const normalized = Math.max(0, Math.min(100, value));
  const level = normalized <= 20 ? "critical" : normalized <= 40 ? "low" : "normal";

  return (
    <div className="condition-meter" data-condition={name} data-level={level}>
      <span className="condition-meter__icon" aria-hidden="true">{CONDITION_ICON[name]}</span>
      <span className="condition-meter__label">{name}</span>
      <span
        className="condition-meter__track"
        role="progressbar"
        aria-label={`${name} ${normalized} of 100${level === "normal" ? "" : `, ${level}`}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={normalized}
      >
        <i className="condition-meter__fill" style={{ width: `${normalized}%` }} />
      </span>
      <b className="condition-meter__value">{normalized}</b>
    </div>
  );
}
