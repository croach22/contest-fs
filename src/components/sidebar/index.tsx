import { useEffect } from "react";
import { Icon } from "@iconify/react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "../ui/accordion";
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
import { useRouter } from "next/navigation";
import { SidebarProps } from "@/types/layout";
import FolderCreateModal from "../action-modal/folder-create-modal";
import { useStore } from "@/context/StoreContext";

export const Sidebar: React.FC<SidebarProps> = observer(
  ({ isSidebarOpen, setIsSidebarOpen, folders: initialFolders }) => {
    const { FoldersStore } = useStore();
    const { folders, setFolders } = FoldersStore;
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
      setFolders(initialFolders);
    }, [initialFolders, setFolders]);

    return (
      <>
        <div
          className={`fixed inset-0 bg-black bg-opacity-50 z-10 ${
            isSidebarOpen ? "block" : "hidden"
          } md:hidden`}
          onClick={() => setIsSidebarOpen(false)}
        ></div>
        <div
          className={`h-screen flex flex-col justify-between p-4 border-r border-[#F9F7F1] border-opacity-30 bg-black max-w-[300px] md:min-w-[228px] absolute md:relative z-20 transform transition-transform duration-300 ${
            isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          } md:translate-x-0`}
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
                    router.push("/dashboard");
                    headerDataStore.setSearchInput("");
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon icon="entypo:images" className="h-5 w-5 text-white" />
                    <span className="text-white text-sm">
                      {/* Get folder name */}
                      {folders[0]?.name || "My Content"}
                    </span>
                  </div>
                </AccordionTrigger>
                {folders[0]?.other_albums &&
                  folders[0]?.other_albums.length > 0 && (
                    <AccordionContent className="ml-6 mt-2 accordionScrollar">
                      {renderFolders(folders[0]?.other_albums)}
                      <FolderCreateModal
                        organizationId={userOrganizationId}
                        userId={folders[0].user_id}
                        parentFolderId={folders[0].id}
                        onCreated={(folder) => {
                          const newOtherAlbums =
                            folders[0].other_albums.concat(folder);
                          const newFolders = folders.map((f) => {
                            if (f.id === folders[0].id) {
                              return { ...f, other_albums: newOtherAlbums };
                            }
                            return f;
                          });
                          setFolders(newFolders);
                        }}
                      />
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
                  afterSelectOrganizationUrl={"/dashboard"}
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
                <p className="text-sm mb-6">
                  Are you sure you want to log out?
                </p>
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
      </>
    );
  },
);
