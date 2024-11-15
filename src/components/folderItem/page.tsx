import { Icon } from "@iconify/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from "@/components/ui/dialog";
  import { Button } from "@/components/ui/button";

const FolderItem = ({ folder, handleDeleteFolder }) => {
    return (
      <div
        className={`flex items-center justify-between max-w-[238px] max-h-[52px] w-full border border-[#F9F7F1] rounded-md px-4 py-2 text-base`}
      >
        <div className="flex gap-2 items-center cursor-pointer w-full">
          <Icon
            icon="material-symbols:folder-outline"
            className="h-5 w-5 text-white"
          />
          <div className="text-white text-sm truncate max-w-[3rem] sm:max-w-[6rem] md:max-w-[8rem] lg:max-w-[12rem] font-medium">
            {folder?.name}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Icon
              icon="entypo:dots-three-vertical"
              className="flex-shrink-0 cursor-pointer text-white text-base"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="text-white bg-black flex flex-col text-sm">
            <DropdownMenuItem className="flex items-center gap-2 px-3 py-2 rounded-md">
              <Icon
                icon="ic:baseline-open-in-full"
                className="text-white text-base"
              />
              Open
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Dialog>
                <DialogTrigger className="flex items-center gap-2 px-3 py-2 rounded-md">
                  <Icon
                    icon="fluent:edit-12-regular"
                    className="text-white text-base"
                  />{" "}
                  Rename Folder
                </DialogTrigger>
                <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-semibold mb-2">
                      Rename Folder
                    </DialogTitle>
                  </DialogHeader>
                  <div className="mb-4">
                    <input
                      type="text"
                      placeholder="New Folder"
                      className="w-full bg-black text-white p-2 rounded border-[#9B9B9B] border focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <DialogClose asChild>
                      <Button
                        variant="ghost"
                        className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                      >
                        Cancel
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button className="bg-white text-black rounded-md py-2">
                        Continue
                      </Button>
                    </DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Dialog>
                <DialogTrigger className="flex items-center gap-2 px-3 py-2 rounded-md">
                  <Icon icon="uiw:delete" className="text-white text-base" />{" "}
                  Delete Folder
                </DialogTrigger>
                <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                  <DialogHeader>
                    <DialogTitle className="text-lg font-semibold mb-2">
                      Delete Folder
                    </DialogTitle>
                  </DialogHeader>
                  <p className="mb-2 text-white">
                    Are you sure you want to delete this folder? This action
                    cannot be undone.
                  </p>
                  <div className="flex justify-end gap-2">
                    <DialogClose asChild>
                      <Button
                        variant="ghost"
                        className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                      >
                        Cancel
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button
                        className="bg-gray-100 text-black rounded-md py-2"
                        onClick={handleDeleteFolder}
                      >
                        Folder Content
                      </Button>
                    </DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };

  export default FolderItem