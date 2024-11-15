import React from "react";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from "@/components/ui/dialog";
  import { Button } from "@/components/ui/button";
  import { Icon } from "@iconify/react";


const CreateFolder = ({isNew}) => {
    return <Dialog>
        <DialogTrigger asChild>
            <button className="flex items-center gap-2 max-w-[208px] max-h-[40px] w-full bg-[#4B4B4B] font-medium rounded-md py-4 pl-4 pr-2 text-sm text-white">
                <Icon
                    icon="fluent:folder-add-28-regular"
                    className="h-5 w-5 text-white"
                />
                {isNew ? "Create New Folder":"Rename Folder"}
            </button>
        </DialogTrigger>
        <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
            <DialogHeader>
                <DialogTitle className="text-left text-xl font-semibold mb-4">
                    Create a new folder
                </DialogTitle>
            </DialogHeader>
            <div className="mb-6">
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
    </Dialog>;
};

export default CreateFolder;
