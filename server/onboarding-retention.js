// Delete storage objects through the Storage API before deleting metadata.
// A failed object deletion leaves the row available for the next scheduled run.
export async function purgeExpiredOnboarding(client) {
  const result = await client.rpc('expired_onboarding');
  if (result.error) throw new Error('Could not list expired applications');
  let deleted = 0;
  for (const application of result.data || []) {
    const directory = `${application.user_id}/${application.id}`;
    const bucket = client.storage.from('onboarding-private');
    const listed = await bucket.list(directory, { limit: 100 });
    if (listed.error) throw new Error('Could not list expired documents');
    const paths = (listed.data || []).map(item => `${directory}/${item.name}`);
    if (paths.length) {
      const removed = await bucket.remove(paths);
      if (removed.error) throw new Error('Could not delete expired documents');
    }
    const removedRecord = await client.rpc('delete_expired_onboarding', { application_id: application.id });
    if (removedRecord.error) throw new Error('Could not delete expired application');
    if (removedRecord.data) deleted++;
  }
  return deleted;
}
