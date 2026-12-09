import { router } from 'expo-router';

import { Button, Details, FinishHero } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { useFinLife } from '@/context/FinLifeContext';
import { money } from '@/utils/format';

export default function MemberRemindedScreen() {
  const { selectedMember, group, stats } = useFinLife();

  const m = stats.members.find((n) => n.name === selectedMember);

  return (
    <ScreenShell title="Pengingat" showBack>
      <FinishHero
        title="Pengingat terkirim"
        subtitle={`Pengingat dikirim ke notifikasi ${selectedMember || 'anggota'}.`}
      />

      <Details
        rows={[
          ['Penerima', selectedMember || '-'],
          ['Grup', group.name],
          ['Total kewajiban', money(m?.due ?? 0)],
          ['Sudah disetor', money(m?.paid ?? 0)],
          ['Kurang', money(Math.max(0, -(m?.balance ?? 0)))],
        ]}
      />

      <Button onClick={() => router.replace('/analytics/status')}>
        Kembali ke status keuangan
      </Button>
      <Button tone="soft" onClick={() => router.replace('/member')}>
        Lihat detail {selectedMember}
      </Button>
    </ScreenShell>
  );
}
