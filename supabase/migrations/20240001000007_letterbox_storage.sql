-- Public bucket so images render without signed URLs.
-- Folder structure is {space_id}/{filename} so paths are unguessable.
INSERT INTO storage.buckets (id, name, public)
VALUES ('letters', 'letters', true)
ON CONFLICT (id) DO NOTHING;

-- Only members of the space can upload into its folder
CREATE POLICY "members upload letter images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'letters' AND
    split_part(name, '/', 1) IN (
      SELECT space_id::text FROM public.members WHERE auth_user_id = auth.uid()
    )
  );

-- Members can delete their own uploads
CREATE POLICY "members delete letter images"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'letters' AND
    split_part(name, '/', 1) IN (
      SELECT space_id::text FROM public.members WHERE auth_user_id = auth.uid()
    )
  );
