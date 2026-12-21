import { useState } from "react";
import { Download, Ellipsis, Eye, Pencil, Trash2 } from "lucide-react";
import { fetchPourOverProfile } from "../../api/pourOver";
import { useMachine } from "../../contexts/MachineProvider";
import { saveJson } from "../../lib/download";
import {
  formatBrewTimeRange,
  formatNumber,
  formatRatio,
  pourOverImageUrl,
  sanitizeProfileFilename,
  type PourOverProfile,
} from "../../lib/pourOver";
import { Menu } from "../ui/Menu";
import { useToast } from "../ui/Toast";
import { accentForeground } from "./ProfileCard";

interface PourOverProfileCardProps {
  profile: PourOverProfile;
  onInspect: (profile: PourOverProfile) => void;
  onEdit?: (profile: PourOverProfile) => void;
  onRequestDelete?: (profile: PourOverProfile) => void;
  className?: string;
}

export const PourOverArt = ({
  profile,
  compact = false,
}: {
  profile: PourOverProfile;
  compact?: boolean;
}) => {
  const { machineUrl } = useMachine();
  const [failed, setFailed] = useState(false);
  const src = pourOverImageUrl(machineUrl, profile.id);
  const accent = profile.display?.accentColor ?? "#8f8f8a";

  if (failed) {
    const customAccent = profile.display?.accentColor;
    const fg = customAccent ? accentForeground(customAccent) : undefined;
    const isLightFg = fg === "#ffffff";
    return (
      <div
        className="flex size-full flex-col justify-between p-3 text-left"
        style={
          customAccent
            ? {
                color: fg,
                background: `radial-gradient(120% 120% at 20% 10%, ${customAccent} 0%, ${customAccent}dd 55%, ${customAccent}bb 100%)`,
              }
            : {
                background: `radial-gradient(120% 120% at 20% 10%, ${accent}66 0%, ${accent}22 50%, transparent 100%), linear-gradient(135deg, ${accent}22, ${accent}55)`,
              }
        }
      >
        {!compact && (
          <>
            <span
              className={
                customAccent
                  ? `inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] tracking-wide uppercase ${
                      isLightFg
                        ? "bg-white/18 text-white"
                        : "bg-black/10 text-black"
                    }`
                  : "inline-flex w-fit rounded-full bg-surface/90 px-2 py-0.5 text-[10px] tracking-wide text-ink uppercase ring-1 ring-line/60 backdrop-blur-sm"
              }
            >
              Pour over
            </span>
            <div
              className={customAccent ? "space-y-0.5" : "space-y-0.5 text-ink"}
            >
              <div className="font-mono text-sm">
                {formatNumber(profile.recipe.coffee_dose_g)}g →{" "}
                {formatNumber(profile.recipe.total_water_g)}g
              </div>
              <div
                className={
                  customAccent ? "text-xs opacity-80" : "text-xs text-ink-2"
                }
              >
                {formatRatio(
                  profile.recipe.coffee_dose_g,
                  profile.recipe.total_water_g,
                )}{" "}
                · {formatNumber(profile.recipe.water_temperature_c)}°C ·{" "}
                {formatBrewTimeRange(
                  profile.recipe.target_total_time_s,
                  profile.recipe.target_total_time_max_s,
                )}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
      className="size-full object-cover"
    />
  );
};

export const PourOverProfileCard = ({
  profile,
  onInspect,
  onEdit,
  onRequestDelete,
  className = "",
}: PourOverProfileCardProps) => {
  const { machineUrl } = useMachine();
  const notify = useToast();
  const [downloading, setDownloading] = useState(false);

  const downloadFullProfile = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const full = await fetchPourOverProfile(machineUrl, profile.id, true);
      saveJson(full, sanitizeProfileFilename(full.name));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Couldn't download profile";
      notify(`Couldn't download ${profile.name}: ${message}`, "error");
    } finally {
      setDownloading(false);
    }
  };

  const menuItems = [
    ...(onEdit
      ? [
          {
            label: "Edit profile",
            icon: <Pencil size={14} />,
            onSelect: () => onEdit(profile),
          },
        ]
      : []),
    {
      label: "View recipe",
      icon: <Eye size={14} />,
      onSelect: () => onInspect(profile),
    },
    {
      label: downloading ? "Downloading…" : "Download JSON",
      icon: <Download size={14} />,
      disabled: downloading,
      onSelect: downloadFullProfile,
    },
    ...(onRequestDelete
      ? [
          {
            label: "Delete",
            icon: <Trash2 size={14} />,
            onSelect: () => onRequestDelete(profile),
          },
        ]
      : []),
  ];

  return (
    <div
      data-profile-id={profile.id}
      data-brew-type="pour_over"
      data-strip-item
      style={
        profile.display?.accentColor
          ? {
              backgroundColor: profile.display.accentColor,
              color: accentForeground(profile.display.accentColor),
            }
          : undefined
      }
      className={`group relative flex flex-col rounded-xl bg-surface p-2 ring-1 ring-line transition-shadow hover:ring-line-strong ${className}`}
    >
      <button
        type="button"
        onClick={() => onInspect(profile)}
        aria-label={`${profile.name} (Pour over)`}
        className="flex min-w-0 flex-col text-left"
      >
        <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-raised">
          <PourOverArt key={profile.id} profile={profile} />
        </div>
        <div className="flex min-h-11 items-center pr-7 pl-1.5">
          <span className="truncate text-[15px]">{profile.name}</span>
        </div>
      </button>
      <div className="absolute right-2 bottom-2">
        <Menu
          label={`${profile.name} options`}
          trigger={<Ellipsis size={16} />}
          triggerClassName="flex size-7 items-center justify-center rounded-md text-current opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/10 focus-visible:opacity-100"
          items={menuItems}
        />
      </div>
    </div>
  );
};
