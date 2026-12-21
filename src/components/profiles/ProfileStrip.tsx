import { useLayoutEffect, useRef } from "react";
import type { Profile } from "@meticulous-home/espresso-profile";
import { ChevronRight, Pencil, Plus } from "lucide-react";
import { useMachine } from "../../contexts/MachineProvider";
import { useDragScroll } from "../../hooks/useDragScroll";
import { useDeviceInfo, usePourOverProfiles } from "../../hooks/useMachineData";
import type { PourOverProfile, ProfileBrewType } from "../../lib/pourOver";
import { Segmented } from "../ui/Segmented";
import { PourOverProfileCard } from "./PourOverProfileCard";
import { ProfileCard } from "./ProfileCard";
import { ProfileImportButton } from "./ProfileImportButton";
import { useOrderedProfiles } from "./useOrderedProfiles";
import { useProfileSelection } from "./ProfileSelection";

const CARD_WIDTH = "w-[184px] sm:w-[200px]";
const ITEM_SELECTOR = "[data-strip-item]";

// Where the strip was scrolled, kept while the Machine tab is unmounted so
// switching tabs brings it back as it was (a reload starts over).
const memory: {
  machineUrl?: string;
  left?: number;
  loadedId?: string;
} = {};

export const ProfileStrip = ({
  tab,
  onTabChange,
  onViewAll,
  onInspectPourOver,
  onRequestDeletePourOver,
  onEditEspresso,
  onEditPourOver,
  onCreateProfile,
}: {
  tab: ProfileBrewType;
  onTabChange: (tab: ProfileBrewType) => void;
  onViewAll: () => void;
  onInspectPourOver: (profile: PourOverProfile) => void;
  onRequestDeletePourOver?: (profile: PourOverProfile) => void;
  onEditEspresso?: (profile: Profile) => void;
  onEditPourOver?: (profile: PourOverProfile) => void;
  onCreateProfile?: (tab: ProfileBrewType) => void;
}) => {
  const { machineUrl } = useMachine();
  const { data: info } = useDeviceInfo();
  const pourOverSupported = !!info?.pour_over_profiles_supported;
  const activeTab: ProfileBrewType = pourOverSupported ? tab : "espresso";
  const { profiles, selected, loaded, isLoading, error } = useOrderedProfiles();
  const pourOver = usePourOverProfiles(pourOverSupported);
  const pourOverProfiles = pourOver.data ?? [];
  const { choose } = useProfileSelection();
  const stripRef = useRef<HTMLDivElement>(null);
  const hasProfiles = profiles.length > 0;
  const loadedId = loaded?.id;
  const activeError = activeTab === "pour_over" ? pourOver.error : error;
  const activeLoading =
    activeTab === "pour_over" ? pourOver.isLoading : isLoading;
  const activeCount =
    activeTab === "pour_over" ? pourOverProfiles.length : profiles.length;
  useDragScroll(stripRef, ITEM_SELECTOR, !activeError);

  // Save the espresso strip position as the tab unmounts. A layout cleanup
  // still runs with the strip attached, so scrollLeft is real (a passive
  // cleanup reads 0).
  useLayoutEffect(() => {
    const strip = stripRef.current;
    return () => {
      if (
        strip &&
        activeTab === "espresso" &&
        memory.machineUrl === machineUrl
      ) {
        memory.left = strip.scrollLeft;
      }
    };
  }, [machineUrl, activeTab]);

  // Before paint: put the espresso strip back where it was. Bring the loaded
  // profile to the front only the first time, or when the machine loads
  // another one (never on a click here, which would move the card away from
  // the pointer). When switching to Pour over, start at the beginning.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    if (activeTab === "pour_over") {
      strip.scrollLeft = 0;
      return;
    }
    if (!hasProfiles) return;
    const sameMachine = memory.machineUrl === machineUrl;
    memory.machineUrl = machineUrl;
    if (loadedId && (!sameMachine || memory.loadedId !== loadedId)) {
      memory.loadedId = loadedId;
      const card = strip.querySelector<HTMLElement>(
        `[data-profile-id="${CSS.escape(loadedId)}"]`,
      );
      if (!card) return;
      const padding = Number.parseFloat(getComputedStyle(strip).paddingLeft);
      strip.scrollTo({ left: card.offsetLeft - padding, behavior: "smooth" });
    } else if (sameMachine && memory.left !== undefined) {
      strip.scrollLeft = memory.left;
    }
  }, [loadedId, hasProfiles, machineUrl, activeTab]);

  return (
    <section aria-labelledby="profiles-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="profiles-heading" className="text-xl text-ink">
            Profiles
          </h2>
          {pourOverSupported && (
            <Segmented
              size="sm"
              label="Profile type"
              value={activeTab}
              onChange={onTabChange}
              options={[
                {
                  value: "espresso",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      Espresso
                      {profiles.length > 0 && (
                        <span className="text-ink-3">{profiles.length}</span>
                      )}
                    </span>
                  ),
                },
                {
                  value: "pour_over",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      Pour over
                      {pourOverProfiles.length > 0 && (
                        <span className="text-ink-3">
                          {pourOverProfiles.length}
                        </span>
                      )}
                    </span>
                  ),
                },
              ]}
            />
          )}
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-sm text-ink-2 hover:text-ink"
        >
          View all
          {activeCount > 0 && <span className="text-ink-3">{activeCount}</span>}
          <ChevronRight size={16} />
        </button>
      </div>

      {activeError ? (
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-2">
          Couldn’t read the {activeTab === "pour_over" ? "pour-over " : ""}
          profiles: {activeError.message}
        </p>
      ) : (
        <div
          ref={stripRef}
          className="no-scrollbar relative -mx-4 flex cursor-grab snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-3 select-none data-[dragging=true]:cursor-grabbing sm:-mx-8 sm:scroll-px-8 sm:px-8 [&[data-dragging=true]_*]:cursor-grabbing"
        >
          {activeLoading
            ? Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className={`${CARD_WIDTH} shrink-0 animate-pulse rounded-xl bg-surface p-2 ring-1 ring-line`}
                >
                  <div className="aspect-square rounded-lg bg-raised" />
                  <div className="mx-1.5 my-4 h-3 w-24 rounded bg-raised" />
                </div>
              ))
            : activeTab === "pour_over"
              ? pourOverProfiles.map((profile) => (
                  <PourOverProfileCard
                    key={profile.id}
                    profile={profile}
                    onInspect={onInspectPourOver}
                    onEdit={onEditPourOver}
                    onRequestDelete={onRequestDeletePourOver}
                    className={`${CARD_WIDTH} shrink-0 snap-start`}
                  />
                ))
              : profiles.map((profile) => (
                  <ProfileCard
                    key={profile.id}
                    profile={profile}
                    selected={profile.id === selected?.id}
                    loaded={profile.id === loaded?.id}
                    onSelect={(choice) => choose(choice.id)}
                    onEdit={onEditEspresso}
                    className={`${CARD_WIDTH} shrink-0 snap-start`}
                  />
                ))}
          {onCreateProfile && (
            <button
              type="button"
              onClick={() => onCreateProfile(activeTab)}
              data-strip-item
              className={`${CARD_WIDTH} flex min-h-[176px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong text-ink-2 transition-colors hover:bg-surface hover:text-ink`}
            >
              <Pencil size={20} strokeWidth={1.5} />
              <span className="text-[15px]">Create profile</span>
              <span className="text-xs text-ink-3">
                {activeTab === "pour_over" ? "Pour over" : "Espresso"}
              </span>
            </button>
          )}
          <ProfileImportButton
            className={`${CARD_WIDTH} flex min-h-[176px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong text-ink-2 transition-colors hover:bg-surface hover:text-ink`}
            label="Add a profile from a JSON file"
            onSaved={(brewType) => {
              if (brewType === "pour_over" && pourOverSupported) {
                onTabChange("pour_over");
              } else {
                onTabChange("espresso");
              }
            }}
            data-strip-item
          >
            <Plus size={22} strokeWidth={1.5} />
            <span className="text-[15px]">New profile</span>
            <span className="text-xs text-ink-3">Import JSON</span>
          </ProfileImportButton>
        </div>
      )}
    </section>
  );
};
