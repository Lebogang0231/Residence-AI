
-- Path convention: {bucket}/{user_id}/{filename}
CREATE POLICY "Users read own folder avatars" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users write own folder avatars" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own folder avatars" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own folder avatars" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users read own student-cards" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'student-cards' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users write own student-cards" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'student-cards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users read own complaint-photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'complaint-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users write own complaint-photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'complaint-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own complaint-photos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'complaint-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
