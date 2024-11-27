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
import CreateFolder from "../createFolder";
import { renderFolders } from "../FolderAccordion";
import { observer } from "mobx-react-lite";
import { Button } from "../ui/button";
import Link from "next/link";
import Image from "next/image";
import { useUser } from "@clerk/nextjs";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { useEffect } from "react";
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

export const Sidebar = observer(() => {
  const { user } = useUser();
  const { session } = useSession();
  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const userOrganizationId = OrganizationDetails.id;

  useEffect(() => {
    if (!albumsFolderStore.albums) {
      albumsFolderStore.fetchAlbums(userOrganizationId);
    }
  }, [userOrganizationId]);

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="h-screen flex flex-col justify-between p-4 border-r border-[#F9F7F1] border-opacity-30 sticky top-0 bg-black min-w-[228px]">
        <div>
          <div className="flex items-center gap-2 mb-8">
            <div className="h-8 w-auto cursor-pointer">
              <ClikLogo />
            </div>
          </div>
          <Accordion type="multiple" className="w-full">
            <AccordionItem value="all-content" className="w-full">
              <AccordionTrigger
                className="flex items-center justify-between py-2 px-2 hover:bg-[#393939] rounded-lg"
                onClick={() => {
                  albumsFolderStore.setSelectedAlbumId(null);
                  albumsFolderStore.setSelectedFolderName("My Content");
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Icon icon="entypo:images" className="h-5 w-5 text-white" />
                  <span className="text-white text-sm">All Content</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="ml-6 mt-2 accordionScrollar">
                {renderFolders(albumsFolderStore?.albums)}
                <CreateFolder isNew={true} isRename={false} />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
        <div>
          {user?.organizationMemberships &&
            user?.organizationMemberships?.length > 0 && (
              <>
                <Link href="/organization-profile">
                  <div className="flex items-center cursor-pointer rounded-md hover:bg-[#393939] p-2">
                    <Image
                      src={OrganizationDetails.imageUrl}
                      alt="profile"
                      width={20}
                      height={20}
                      className="mr-3 text-white"
                    />
                    <span className="text-sm text-white">
                      {OrganizationDetails.name}
                    </span>
                  </div>
                </Link>
              </>
            )}
          {user?.organizationMemberships &&
            user?.organizationMemberships?.length > 1 && (
              <>
                <div className="flex items-center cursor-pointer rounded-md mb-2 hover:bg-[#393939]">
                  <span className="text-sm text-white">
                    <OrganizationSwitcher />
                  </span>
                </div>
              </>
            )}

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
    </DndProvider>
  );
});
