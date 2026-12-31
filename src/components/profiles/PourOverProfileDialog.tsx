import { useEffect, useState } from "react";
import { Download, Pencil, Trash2 } from "lucide-react";
import { fetchPourOverProfile } from "../../api/pourOver";
import { useMachine } from "../../contexts/MachineProvider";
import { useDeletePourOverProfile } from "../../hooks/useMachineData";
import { saveJson } from "../../lib/download";
import {
  formatBrewTime,
  formatBrewTimeRange,
  formatNumber,
  formatPourPattern,
  formatRatio,
  sanitizeProfileFilename,
  type PourOverProfile,
} from "../../lib/pourOver";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { useToast } from "../ui/Toast";
import { PourOverArt } from "./PourOverProfileCard";

interface PourOverProfileDialogProps {
  profile: PourOverProfile | null;
  initialConfirmDelete?: boolean;
  onEdit?: (profile: PourOverProfile) => void;
  onClose: () => void;
}

const StatTile = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl bg-raised/60 px-3 py-2.5">
    <div className="text-[11px] text-ink-3">{label}</div>
    <div className="mt-0.5 font-mono text-sm text-ink">{value}</div>
  </div>
);

export const PourOverProfileDialog = ({
  profile,
  initialConfirmDelete = false,
  onEdit,
  onClose,
}: PourOverProfileDialogProps) => {
  const { machineUrl } = useMachine();
  const deleteProfile = useDeletePourOverProfile();
  const notify = useToast();
  const [confirmDelete, setConfirmDelete] = useState(initialConfirmDelete);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setConfirmDelete(initialConfirmDelete);
  }, [profile?.id, initialConfirmDelete]);

  const handleDownload = async () => {
    if (!profile || downloading) return;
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

  const handleDelete = () => {
    if (!profile) return;
    deleteProfile.mutate(profile.id, {
      onSuccess: () => {
        notify(`${profile.name} deleted`, "success");
        onClose();
      },
      onError: (error) =>
        notify(`Couldn't delete ${profile.name}: ${error.message}`, "error"),
    });
  };

  const recipe = profile?.recipe;
  const setupRows: Array<{ label: string; value: string }> = [];
  if (recipe?.brewer) {
    const parts = [
      recipe.brewer.name,
      recipe.brewer.size,
      recipe.brewer.material,
    ].filter(Boolean);
    setupRows.push({ label: "Brewer", value: parts.join(" · ") });
  }
  if (recipe?.filter) {
    const parts = [recipe.filter.name, recipe.filter.preparation].filter(
      Boolean,
    );
    setupRows.push({ label: "Filter", value: parts.join(" — ") });
  }
  if (recipe?.grind) {
    const ref = [recipe.grind.reference_grinder, recipe.grind.reference_setting]
      .filter(Boolean)
      .join(" ");
    const parts = [
      recipe.grind.description,
      typeof recipe.grind.target_microns === "number"
        ? `${formatNumber(recipe.grind.target_microns, 0)} µm`
        : null,
      ref || null,
    ].filter(Boolean);
    setupRows.push({ label: "Grind", value: parts.join(" · ") });
  }
  if (recipe?.water) {
    const parts = [
      recipe.water.name,
      typeof recipe.water.total_hardness_ppm === "number"
        ? `${formatNumber(recipe.water.total_hardness_ppm, 0)} ppm GH`
        : null,
      typeof recipe.water.alkalinity_ppm === "number"
        ? `${formatNumber(recipe.water.alkalinity_ppm, 0)} ppm KH`
        : null,
    ].filter(Boolean);
    if (parts.length > 0) {
      setupRows.push({ label: "Water", value: parts.join(" · ") });
    }
  }
  if (recipe?.preparation) {
    setupRows.push({ label: "Preparation", value: recipe.preparation });
  }

  return (
    <Dialog
      open={profile !== null}
      onClose={onClose}
      size="lg"
      title={profile?.name ?? "Pour Over profile"}
      description={
        profile ? `By ${profile.author} · Pour over recipe` : undefined
      }
      footer={
        profile ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {confirmDelete ? (
                <>
                  <span className="text-xs text-bad">Delete this profile?</span>
                  <Button
                    size="sm"
                    variant="danger"
                    loading={deleteProfile.isPending}
                    onClick={handleDelete}
                  >
                    Delete
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={deleteProfile.isPending}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(true)}
                  className="text-ink-2 hover:text-bad"
                >
                  <Trash2 size={15} />
                  Delete
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {onEdit && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    onClose();
                    onEdit(profile);
                  }}
                >
                  <Pencil size={15} />
                  Edit profile
                </Button>
              )}
              <Button
                variant="secondary"
                loading={downloading}
                onClick={handleDownload}
              >
                {!downloading && <Download size={15} />}
                Download JSON
              </Button>
              <Button variant="primary" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {profile && recipe && (
        <div className="space-y-5">
          {(profile.display?.shortDescription ||
            profile.display?.description) && (
            <div className="flex items-start gap-4">
              <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-raised">
                <PourOverArt key={profile.id} profile={profile} compact />
              </div>
              <div className="min-w-0 space-y-1 text-sm text-ink-2">
                {profile.display?.shortDescription && (
                  <p className="text-ink">{profile.display.shortDescription}</p>
                )}
                {profile.display?.description &&
                  profile.display.description !==
                    profile.display.shortDescription && (
                    <p>{profile.display.description}</p>
                  )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <StatTile
              label="Dose"
              value={`${formatNumber(recipe.coffee_dose_g)} g`}
            />
            <StatTile
              label="Water"
              value={`${formatNumber(recipe.total_water_g)} g`}
            />
            <StatTile
              label="Ratio"
              value={formatRatio(recipe.coffee_dose_g, recipe.total_water_g)}
            />
            <StatTile
              label="Water temp"
              value={`${formatNumber(recipe.water_temperature_c)} °C`}
            />
            <StatTile
              label="Target time"
              value={formatBrewTimeRange(
                recipe.target_total_time_s,
                recipe.target_total_time_max_s,
              )}
            />
          </div>

          {setupRows.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs tracking-wide text-ink-3 uppercase">
                Setup
              </h3>
              <dl className="divide-y divide-line rounded-xl border border-line bg-canvas/50 text-sm">
                {setupRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[100px_minmax(0,1fr)] gap-3 px-3.5 py-2.5"
                  >
                    <dt className="text-ink-3">{row.label}</dt>
                    <dd className="text-ink">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xs tracking-wide text-ink-3 uppercase">
                Pours
              </h3>
              <span className="text-xs text-ink-3">
                {profile.stages.length}{" "}
                {profile.stages.length === 1 ? "stage" : "stages"}
              </span>
            </div>
            <ol className="divide-y divide-line rounded-xl border border-line bg-canvas/50">
              {profile.stages.map((stage) => {
                const pattern = formatPourPattern(stage.pour.pattern);
                const flowText = stage.pour.flow_range_g_s
                  ? `${formatNumber(stage.pour.flow_range_g_s[0])}–${formatNumber(stage.pour.flow_range_g_s[1])} g/s`
                  : `${formatNumber(stage.pour.flow_rate_g_s)} g/s`;
                return (
                  <li key={stage.key} className="px-3.5 py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs text-ink-3">
                          {formatBrewTime(stage.starts_at_s)}
                        </span>
                        <span className="text-sm text-ink">{stage.name}</span>
                      </div>
                      <div className="font-mono text-xs text-ink-2">
                        +{formatNumber(stage.pour.water_g)} g →{" "}
                        {formatNumber(stage.pour.target_cumulative_water_g)} g
                      </div>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 pl-10 text-xs text-ink-2">
                      <span>{formatNumber(stage.pour.duration_s)} s pour</span>
                      <span>{flowText}</span>
                      {pattern && <span>{pattern}</span>}
                      {typeof stage.pour.height_cm === "number" && (
                        <span>{formatNumber(stage.pour.height_cm)} cm</span>
                      )}
                      {typeof stage.temperature_c === "number" && (
                        <span>{formatNumber(stage.temperature_c)} °C</span>
                      )}
                    </div>
                    {stage.note && (
                      <p className="mt-1.5 pl-10 text-xs text-ink-3">
                        {stage.note}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <p className="text-xs text-ink-3">
            Guided Pour Over recipes run from the Dial on the machine.
          </p>
        </div>
      )}
    </Dialog>
  );
};
