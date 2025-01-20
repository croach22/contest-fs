import foldersService from '@/services/folders.service';
import { notFound } from 'next/navigation';
import { DashboardClient } from './components/client';
import { auth } from '@clerk/nextjs/server';
import apiService from '@/services/api.service';

export default async function NewDashboardPage(
  properties: Readonly<{
    params: Promise<{ folderIds?: string[] }>;
  }>
) {
  const { getToken, orgId } = await auth()
  await apiService.setAuthToken(await getToken())
  
  const { folderIds } = await properties.params
  let folderId: number | undefined

  if (!folderIds) {
    if (!orgId) return notFound()
    const folders = await foldersService.getAlbums(orgId);
    if (folders.length === 0) return notFound()
    folderId = folders[0].id
  } else {
    folderId = Number(folderIds[folderIds.length - 1])
  }
  if (!folderId) return notFound()

  const folder = await foldersService.getFolderById(folderId)


  if (!folder) return notFound()

  return (
    <DashboardClient folder={folder} />
  );
}