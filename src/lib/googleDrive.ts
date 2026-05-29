export interface DriveFolder {
  id: string;
  name: string;
}

/**
 * Lists subfolders in the user's Google Drive.
 */
export async function listDriveFolders(token: string): Promise<DriveFolder[]> {
  try {
    const q = encodeURIComponent("mimeType = 'application/vnd.google-apps.folder' and trashed = false");
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=100`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to list folders: ${errText}`);
    }

    const data = await res.json();
    return data.files || [];
  } catch (error) {
    console.error('Error listing Drive Folders:', error);
    throw error;
  }
}

/**
 * Searches for a folder by name, creating it if it doesn't already exist.
 */
export async function findOrCreateFolder(token: string, folderName: string): Promise<DriveFolder> {
  try {
    const cleanName = folderName.replace(/'/g, "\\'");
    const q = encodeURIComponent(`mimeType = 'application/vnd.google-apps.folder' and name = '${cleanName}' and trashed = false`);
    
    // Search first
    const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (searchData.files && searchData.files.length > 0) {
        return searchData.files[0];
      }
    }

    // Create if not found
    const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text();
      throw new Error(`Failed to create folder: ${errText}`);
    }

    const createdFolder = await createRes.json();
    return {
      id: createdFolder.id,
      name: folderName,
    };
  } catch (error) {
    console.error('Error finding or creating folder:', error);
    throw error;
  }
}

/**
 * Robust two-step PDF upload to Google Drive:
 * 1. Create file metadata (Title, placement folder)
 * 2. Upload binary file media
 */
export async function uploadPdfToDrive(
  token: string,
  pdfBlob: Blob,
  filename: string,
  folderId?: string
): Promise<{ id: string; name: string; webViewLink?: string }> {
  try {
    // Step 1: Create Metadata
    const metadata: Record<string, any> = {
      name: filename,
      mimeType: 'application/pdf',
    };

    if (folderId) {
      metadata.parents = [folderId];
    }

    const metadataRes = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    });

    if (!metadataRes.ok) {
      const errText = await metadataRes.text();
      throw new Error(`Step 1 (metadata creation) failed: ${errText}`);
    }

    const fileMeta = await metadataRes.json();
    const fileId = fileMeta.id;

    // Step 2: Upload media via media upload route
    const mediaRes = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/pdf',
      },
      body: pdfBlob,
    });

    if (!mediaRes.ok) {
      const errText = await mediaRes.text();
      throw new Error(`Step 2 (media stream patch) failed: ${errText}`);
    }

    // Step 3: Optional Fetch webViewLink so motorist can inspect right away
    const infoRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,webViewLink`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (infoRes.ok) {
      return await infoRes.json();
    }

    return { id: fileId, name: filename };
  } catch (error) {
    console.error('Upload to Drive failed:', error);
    throw error;
  }
}
