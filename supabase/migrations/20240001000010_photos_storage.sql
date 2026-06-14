-- Public bucket for photo gallery images.
INSERT INTO storage.buckets (id, name, public)
  VALUES ('photos', 'photos', true)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "space members can upload photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'photos' AND
    (storage.foldername(name))[1] IN (
      SELECT space_id::text FROM members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "photos are publicly readable"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'photos');

CREATE POLICY "space members can delete own photos"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'photos' AND
    (storage.foldername(name))[1] IN (
      SELECT space_id::text FROM members WHERE auth_user_id = auth.uid()
    )
  );
