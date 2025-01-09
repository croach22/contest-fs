import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "../ui/accordion";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { OrganizationSwitcher, SignOutButton } from "@clerk/nextjs";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import ClikLogo from "../clicklogo";
import { renderFolders } from "../FolderAccordion";
import { observer } from "mobx-react-lite";
import { Button } from "../ui/button";
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import { headerDataStore } from "@/store/HeaderDataStore";
import FileFolderActionModal from "../fileFolderActionModal";
import { useRouter } from "next/navigation";
import { SidebarProps } from "@/types/layout";

export const Sidebar: React.FC<SidebarProps> = observer(
  ({ isSidebarOpen, setIsSidebarOpen }) => {
    const [isMobileView, setIsMobileView] = useState(window.innerWidth <= 768);
    const router = useRouter();
    const { session } = useSession();
    const OrganizationDetails = getLastActiveOrganizationDetails(
      session?.user.organizationMemberships,
      session?.lastActiveOrganizationId,
    );
    const userOrganizationId = OrganizationDetails.id;

    const handleLogoClick = () => {
      router.push("/dashboard");
    };

    useEffect(() => {
      if (!albumsFolderStore.albums) {
        albumsFolderStore.fetchAlbums(userOrganizationId);
      }
    }, [userOrganizationId, OrganizationDetails]);

    useEffect(() => {
      const fetchAlbumsData = async () => {
        if (!albumsFolderStore.selectedAlbumId) {
          await albumsFolderStore.fetchAlbums(userOrganizationId);
        } else {
          await albumsFolderStore.fetchSelectedFolderDetails(
            albumsFolderStore.selectedAlbumId,
          );
        }
      };
      fetchAlbumsData();
    }, [albumsFolderStore.selectedAlbumId, userOrganizationId]);

    useEffect(() => {
      const handleResize = () => {
        setIsMobileView(window.innerWidth <= 768);
      };

      handleResize();

      window.addEventListener("resize", handleResize);
      return () => {
        window.removeEventListener("resize", handleResize);
      };
    }, []);

    if (isMobileView && !isSidebarOpen) {
      return <></>;
    }
    return (
      <div
        className={`h-screen flex flex-col justify-between p-4 border-r border-[#F9F7F1] border-opacity-30 md:sticky top-0 bg-black max-w-[300px] md:min-w-[228px] absolute z-20`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-8">
            <div
              className="h-8 w-auto cursor-pointer"
              onClick={handleLogoClick}
            >
              <ClikLogo />
            </div>
            <div
              className="text-white block md:hidden cursor-pointer"
              onClick={() => setIsSidebarOpen(false)}
            >
              <Icon
                icon="material-symbols:close-rounded"
                className="text-2xl"
              />
            </div>
          </div>
          <Accordion
            type="multiple"
            className="w-full"
            defaultValue={["all-content"]}
          >
            <AccordionItem value="all-content" className="w-full">
              <AccordionTrigger
                className="flex items-center justify-between py-2 px-2 hover:bg-[#393939] rounded-lg"
                onClick={() => {
                  albumsFolderStore.setSelectedAlbumId(
                    albumsFolderStore?.albums[0]?.id,
                  );
                  albumsFolderStore.setSelectedFolderName(
                    albumsFolderStore?.albums[0]?.name,
                  );
                  headerDataStore.setSearchInput("");
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Icon icon="entypo:images" className="h-5 w-5 text-white" />
                  <span className="text-white text-sm">
                    {albumsFolderStore?.albums[0]?.name || "My Content"}
                  </span>
                </div>
              </AccordionTrigger>
              {albumsFolderStore?.albums[0]?.other_albums &&
                albumsFolderStore?.albums[0]?.other_albums.length > 0 && (
                  <AccordionContent className="ml-6 mt-2 accordionScrollar">
                    {renderFolders(albumsFolderStore?.albums[0]?.other_albums)}
                    <FileFolderActionModal isCreateFolder />
                  </AccordionContent>
                )}
            </AccordionItem>
          </Accordion>
        </div>

        <div>
          <div className="flex items-center cursor-pointer rounded-md mb-2 hover:bg-[#393939]">
            <span className="text-sm text-white">
              <OrganizationSwitcher
                hidePersonal={true}
                appearance={{
                  elements: {
                    organizationSwitcherTrigger: "text-white",
                    organizationSwitcherTriggerIcon: "text-white",
                  },
                }}
              />
            </span>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <div className="flex items-center cursor-pointer mb-8 ml-2">
                <Icon
                  icon="ri:logout-circle-r-line"
                  className="h-5 w-5 mr-3 text-white"
                />
                <span className="text-sm text-white">Logout</span>
              </div>
            </DialogTrigger>
            <DialogContent className="max-w-sm bg-black text-white rounded-lg p-6 shadow-lg">
              <DialogHeader>
                <DialogTitle className="text-xl font-semibold mb-4">
                  Confirm Logout
                </DialogTitle>
              </DialogHeader>
              <p className="text-sm mb-6">Are you sure you want to log out?</p>
              <div className="flex justify-end gap-2">
                <DialogClose>
                  <Button
                    className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                    variant="ghost"
                  >
                    Cancel
                  </Button>
                </DialogClose>

                <DialogClose>
                  <SignOutButton>
                    <Button
                      className="bg-white text-black rounded-md py-2 hover:bg-white"
                      variant="ghost"
                      onClick={() => {
                        albumsFolderStore.resetData();
                      }}
                    >
                      Logout
                    </Button>
                  </SignOutButton>
                </DialogClose>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    );
  },
);
