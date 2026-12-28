import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { canUseCaptureJob } from '@/lib/analysis-runs';
import { FILE_UPLOAD } from '@/lib/constants';
import { hasPrivateImages, uploadPrivateImage, withImageLinks } from '@/lib/private-images';
import { getUserId } from '@/lib/session';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const captureJobId = formData.get('captureJobId') as string;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!captureJobId) {
      return NextResponse.json({ error: 'No capture job ID provided' }, { status: 400 });
    }

    // The ID becomes part of the storage path
    if (!/^[\w-]+$/.test(captureJobId) || !(await canUseCaptureJob(userId, captureJobId))) {
      return NextResponse.json({ error: 'Capture job not found' }, { status: 404 });
    }

    // The analysis can't read other image types
    if (!(FILE_UPLOAD.ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      return NextResponse.json({ error: 'Only PNG, JPG and WebP images are allowed' }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 10MB' }, { status: 400 });
    }

    const timestamp = Date.now();
    const originalName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const ext = originalName.split('.').pop() || 'png';
    const baseName = originalName.replace(/\.[^/.]+$/, '');
    const filename = `custom_${timestamp}_${baseName}.${ext}`;
    const storagePath = `job_${captureJobId}/${filename}`;

    const bytes = await file.arrayBuffer();
    const uploaded = {
      success: true,
      filename,
      path: storagePath,
      size: file.size,
      type: file.type,
      timestamp: new Date().toISOString(),
    };

    if (formData.get('private') === 'true' || (await hasPrivateImages(captureJobId))) {
      const { error, url } = await uploadPrivateImage(storagePath, Buffer.from(bytes), file.type);
      if (error) {
        console.error('Supabase upload error:', error);
        return NextResponse.json({ error: 'Failed to upload to storage' }, { status: 500 });
      }
      return NextResponse.json(await withImageLinks({ ...uploaded, storageUrl: url }, captureJobId));
    }

    const { error } = await supabase.storage
      .from('screenshots')
      .upload(storagePath, Buffer.from(bytes), { contentType: file.type, upsert: true });

    if (error) {
      console.error('Supabase upload error:', error);
      return NextResponse.json({ error: 'Failed to upload to storage' }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage
      .from('screenshots')
      .getPublicUrl(storagePath);

    return NextResponse.json({ ...uploaded, storageUrl: publicUrl });

  } catch (error) {
    console.error('Error uploading screenshot:', error);
    return NextResponse.json({ error: 'Failed to upload screenshot' }, { status: 500 });
  }
}
