-- Run this in Supabase Dashboard → SQL Editor AFTER the main migration.

-- Avatars (public CDN bucket)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg','image/png','image/webp','image/gif']);

-- Initiative proof screenshots (private)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('initiative-proofs', 'initiative-proofs', false, 5242880, ARRAY['image/jpeg','image/png','image/webp']);

-- Storage policies (service-role bypasses these; anon key uses them)
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "avatars_auth_upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "avatars_auth_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'avatars');

CREATE POLICY "proofs_auth_upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'initiative-proofs');
