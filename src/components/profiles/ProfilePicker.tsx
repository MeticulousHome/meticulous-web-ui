import { useEffect, useMemo, useState } from "react";
import type { Profile } from "@meticulous-home/espresso-profile";
import { Plus, Search, Upload } from "lucide-react";
import { useDeviceInfo, usePourOverProfiles } from "../../hooks/useMachineData";
import {
  filterPourOverProfiles,
  type PourOverProfile,
  type ProfileBrewType,
} from "../../lib/pourOver";
import { Dialog } from "../ui/Dialog";
import { Segmented } from "../ui/Segmented";
import { Spinner } from "../ui/Spinner";
import { PourOverProfileCard } from "./PourOverProfileCard";
import { ProfileCard } from "./ProfileCard";
import { ProfileImportButton } from "./ProfileImportButton";
import { useOrderedProfiles } from "./useOrderedProfiles";
import { useProfileSelection } from "./ProfileSelection";

export const ProfilePicker = ({
  open,
  initialTab = "espresso",
  onClose,
  onInspectPourOver,
  onRequestDeletePourOver,
  onEditEspresso,
  onEditPourOver,
  onCreateProfile,
}: {
  open: boolean;
  initialTab?: ProfileBrewType;
  onClose: () => void;
  onInspectPourOver: (profile: PourOverProfile) => void;
  onRequestDeletePourOver?: (profile: PourOverProfile) => void;
  onEditEspresso?: (profile: Profile) => void;
  onEditPourOver?: (profile: PourOverProfile) => void;
  onCreateProfile?: (tab: ProfileBrewType) => void;
}) => {
  const { data: info } = useDeviceInfo();
  const pourOverSupported = !!info?.pour_over_profiles_supported;
  const { profiles, selected, loaded, isLoading, error } = useOrderedProfiles();
  const pourOver = usePourOverProfiles(pourOverSupported);
  const pourOverProfiles = useMemo(() => pourOver.data ?? [], [pourOver.data]);
  const { choose } = useProfileSelection();
  const [tab, setTab] = useState<ProfileBrewType>(initialTab);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) {
      setTab(pourOverSupported ? initialTab : "espresso");
      setQuery("");
    }
  }, [open, initialTab, pourOverSupported]);

  const activeTab: ProfileBrewType = pourOverSupported ? tab : "espresso";

  const filteredEspresso = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return profiles;
    return profiles.filter(
      (profile) =>
        profile.name.toLowerCase().includes(needle) ||
        profile.author?.toLowerCase().includes(needle),
    );
  }, [profiles, query]);

  const filteredPourOver = useMemo(
    () => filterPourOverProfiles(pourOverProfiles, query),
    [pourOverProfiles, query],
  );

  const activeLoading =
    activeTab === "pour_over" ? pourOver.isLoading : isLoading;
  const activeError = activeTab === "pour_over" ? pourOver.error : error;
  const activeTotal =
    activeTab === "pour_over" ? pourOverProfiles.length : profiles.length;
  const activeFilteredCount =
    activeTab === "pour_over"
      ? filteredPourOver.length
      : filteredEspresso.length;

  const description =
    activeTab === "pour_over"
      ? `${pourOverProfiles.length} pour-over ${pourOverProfiles.length === 1 ? "profile" : "profiles"} on this machine. Select one to inspect the recipe or download JSON.`
      : `${profiles.length} on this machine. Pick one, then run it with Start shot.`;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title="Profiles"
      description={description}
      footer={
        <>
          {onCreateProfile && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateProfile(activeTab);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-sm text-canvas transition-opacity hover:opacity-90"
            >
              <Plus size={16} />
              Create profile
            </button>
          )}
          <ProfileImportButton
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-raised px-4 text-sm text-ink hover:bg-raised-hover"
            onSaved={(brewType) => {
              if (brewType === "pour_over" && pourOverSupported) {
                setTab("pour_over");
              } else {
                setTab("espresso");
              }
            }}
          >
            <Upload size={16} />
            Import JSON
          </ProfileImportButton>
        </>
      }
    >
      <div className="sticky top-0 z-10 -mx-6 mb-4 flex flex-wrap items-center gap-3 bg-surface px-6 pb-2">
        {pourOverSupported && (
          <Segmented
            size="md"
            label="Profile type"
            value={activeTab}
            onChange={setTab}
            options={[
              {
                value: "espresso",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    Espresso
                    <span className="text-ink-3">{profiles.length}</span>
                  </span>
                ),
              },
              {
                value: "pour_over",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    Pour over
                    <span className="text-ink-3">
                      {pourOverProfiles.length}
                    </span>
                  </span>
                ),
              },
            ]}
          />
        )}
        <label className="flex h-10 min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-line-strong bg-canvas px-3 focus-within:border-ink-2">
          <Search size={16} className="text-ink-3" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={
              activeTab === "pour_over"
                ? "Search by name, author, or brewer"
                : "Search by name or author"
            }
            className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-3 focus:outline-none"
          />
        </label>
      </div>
      {activeLoading ? (
        <div className="flex justify-center py-12 text-ink-3">
          <Spinner className="size-6" />
        </div>
      ) : activeError ? (
        <p className="py-8 text-center text-sm text-bad">
          {activeError.message}
        </p>
      ) : activeTotal === 0 ? (
        <p className="py-8 text-center text-sm text-ink-3">
          {activeTab === "pour_over"
            ? "No pour-over profiles on this machine yet. Import a JSON file or send one from Community."
            : "No profiles on this machine yet."}
        </p>
      ) : activeFilteredCount === 0 ? (
        <p className="py-8 text-center text-sm text-ink-3">
          No profile matches “{query}”.
        </p>
      ) : activeTab === "pour_over" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredPourOver.map((profile) => (
            <PourOverProfileCard
              key={profile.id}
              profile={profile}
              onInspect={(choice) => {
                onClose();
                onInspectPourOver(choice);
              }}
              onEdit={
                onEditPourOver
                  ? (choice) => {
                      onClose();
                      onEditPourOver(choice);
                    }
                  : undefined
              }
              onRequestDelete={
                onRequestDeletePourOver
                  ? (choice) => {
                      onClose();
                      onRequestDeletePourOver(choice);
                    }
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredEspresso.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              selected={profile.id === selected?.id}
              loaded={profile.id === loaded?.id}
              onSelect={(choice) => {
                choose(choice.id);
                onClose();
              }}
              onEdit={
                onEditEspresso
                  ? (choice) => {
                      onClose();
                      onEditEspresso(choice);
                    }
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </Dialog>
  );
};
