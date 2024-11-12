import handleProtectedApiCall from '@/app/api/config/handleProtectedApiCall';
import { v4 as uuid } from 'uuid'
const INGEST_BUCKET = 'clik-media-content-staging'
const getPresignedURL = async (file: File, token: string) => {
  const presignedurl: string = '';
  const paylaod = {
    key: buildKey(file),
    bucket: INGEST_BUCKET,
    eventId: null,
    sub: "",
    filename: file.name,
    metadata: buildMetadata(file)
  }
  await handleProtectedApiCall(
    '/presignedurl',
    'POST',
    paylaod,
    token,
    (response) => {
      console.log("response =?0", response)
    },
    (errorMessage) => {
      console.log('errorMessage =?', errorMessage)
    }
  )
}


const buildKey = (file: File) => {
  const organizationId = uuid() //TODO- Need to made this dynamic
  return `content-uploads/${organizationId}/${uuid()}_${
    file.name
  }`;
};

const buildMetadata = (file: File) => {
  return {
    displayable: "true",
    filename: file.name,
    sub: "", // TODO - Need to make this dynamic
    organization_id: uuid(), // TODO- Need to make this dynmaic,
    album_id: "992",  // TODO - Need to make this dynamic
  };
};
