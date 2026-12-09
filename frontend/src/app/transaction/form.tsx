import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  Avatar,
  Banner,
  Button,
  DatePickerField,
  ErrorAlert,
  Field,
  GroupPicker,
  InputBox,
  MemberPicker,
  Panel,
  Segments,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette, Radius } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { formatDots, money, parseNumber, personTone } from '@/utils/format';

export default function TransactionFormScreen() {
  const { mode: rawMode } = useLocalSearchParams<{ mode?: string }>();
  const mode: 'deposit' | 'expense' | 'edit' =
    rawMode === 'expense' ? 'expense' : rawMode === 'edit' ? 'edit' : 'deposit';

  const {
    profile,
    groups,
    group,
    setGroupId,
    currentTx,
    offline,
    draft,
    setDraft,
    saveTransaction,
  } = useFinLife();

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isExpense =
    mode === 'expense' || (mode === 'edit' && currentTx?.kind === 'Pengeluaran');
  const title =
    mode === 'edit'
      ? 'Koreksi transaksi'
      : isExpense
        ? 'Pengeluaran baru'
        : 'Catat setoran';

  const amount = parseNumber(draft.amount);
  const count = draft.members.length;
  const distributed = draft.members.reduce((s, m) => s + (draft.shares[m] ?? 0), 0);

  const handleSave = async () => {
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      const result = await saveTransaction(mode);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.destination === 'history') {
        router.replace('/transaction/history');
      } else {
        router.replace(`/transaction/result?kind=${result.destination}`);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenShell title={title} showBack>
      {mode !== 'edit' && (
        <GroupPicker
          groups={groups}
          selectedGroup={group}
          onSelect={(next) => {
            setGroupId(next.id);
            setDraft((d) => ({
              ...d,
              who: profile.name,
              members: next.members,
              shares: {},
            }));
          }}
        />
      )}

      {(!isExpense || offline) && (
        <Banner tone={offline ? 'amber' : 'blue'} icon="online">
          {offline
            ? 'Mode offline · disimpan di perangkat'
            : 'Input bisa disimpan saat offline'}
        </Banner>
      )}

      {!isExpense && (
        <View style={styles.payerBlock}>
          <Text style={styles.payerLabel}>Disetor oleh (akunmu)</Text>
          <Avatar name={profile.name} size={48} fontSize={14} />
          <Text style={styles.payerName}>{profile.name}</Text>
        </View>
      )}

      {isExpense && (
        <Field label="Nama pengeluaran">
          <InputBox
            value={draft.title}
            onChangeText={(text) => setDraft({ ...draft, title: text })}
            placeholder="Galon & sabun"
          />
        </Field>
      )}

      <Field label={isExpense ? 'Total nominal' : 'Nominal setoran'}>
        <View
          style={[
            styles.amountBox,
            isExpense ? styles.amountBoxExpense : styles.amountBoxDeposit,
          ]}>
          <Text style={styles.rpPrefix}>Rp</Text>
          <TextInput
            value={draft.amount}
            onChangeText={(text) => {
              const num = parseNumber(text);
              setDraft({ ...draft, amount: text ? formatDots(num) : '' });
            }}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor={Palette.navMuted}
            style={[
              styles.amountInput,
              isExpense ? styles.amountInputExpense : styles.amountInputDeposit,
            ]}
          />
        </View>
      </Field>

      <View style={styles.twoCol}>
        {isExpense && (
          <View style={styles.colItem}>
            <Field label="Dibayar oleh">
              <MemberPicker
                members={group.members}
                value={draft.who}
                onSelect={(who) => setDraft({ ...draft, who })}
              />
            </Field>
          </View>
        )}

        <View style={styles.colItem}>
          <Field label="Tanggal">
            <DatePickerField
              value={draft.date}
              onChange={(date) => setDraft({ ...draft, date })}
            />
          </Field>
        </View>

        {!isExpense && (
          <View style={styles.colItem}>
            <Field label="Keterangan">
              <InputBox
                value={draft.title}
                onChangeText={(text) => setDraft({ ...draft, title: text })}
                placeholder="Kas bulanan"
              />
            </Field>
          </View>
        )}
      </View>

      {isExpense && (
        <>
          <Segments
            choices={['Bagi rata', 'Nominal sendiri']}
            value={draft.custom ? 'Nominal sendiri' : 'Bagi rata'}
            change={(v) => setDraft({ ...draft, custom: v === 'Nominal sendiri' })}
          />

          <View style={styles.splitHeader}>
            <Text style={styles.splitHeaderLabel}>Dibagi ke</Text>
            <Text style={styles.splitHeaderLabel}>{count} dipilih</Text>
          </View>

          <View style={styles.splitList}>
            {group.members.map((n) => {
              const checked = draft.members.includes(n);
              const idx = draft.members.indexOf(n);
              const equalShare =
                count > 0
                  ? Math.floor(amount / count) + (idx < amount % count ? 1 : 0)
                  : 0;

              return (
                <Panel key={n} style={styles.splitRow}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                    onPress={() =>
                      setDraft({
                        ...draft,
                        members: checked
                          ? draft.members.filter((m) => m !== n)
                          : [...draft.members, n],
                      })
                    }
                    style={styles.splitCheckArea}>
                    <View
                      style={[
                        styles.checkbox,
                        checked && styles.checkboxChecked,
                      ]}>
                      {checked && (
                        <Feather name="check" size={14} color={Palette.white} />
                      )}
                    </View>
                    <Avatar name={n} tone={personTone(n)} size={26} fontSize={10} />
                    <Text style={styles.splitMemberName}>{n}</Text>
                  </Pressable>

                  {checked &&
                    (draft.custom ? (
                      <TextInput
                        accessibilityLabel={`Nominal ${n}`}
                        value={
                          draft.shares[n] !== undefined && draft.shares[n] > 0
                            ? formatDots(draft.shares[n])
                            : ''
                        }
                        onChangeText={(text) =>
                          setDraft({
                            ...draft,
                            shares: { ...draft.shares, [n]: parseNumber(text) },
                          })
                        }
                        keyboardType="number-pad"
                        placeholder="Rp 0"
                        placeholderTextColor={Palette.navMuted}
                        style={styles.customShareInput}
                      />
                    ) : (
                      <Text style={styles.equalShareText}>{money(equalShare)}</Text>
                    ))}
                </Panel>
              );
            })}
          </View>

          {draft.custom && (
            <Banner tone={distributed === amount ? 'mint' : 'amber'}>
              Total pembagian {money(distributed)} ·{' '}
              {distributed === amount
                ? 'Sudah pas'
                : `Selisih ${money(Math.abs(amount - distributed))}`}
            </Banner>
          )}
        </>
      )}

      <ErrorAlert message={error} />

      <View style={styles.submitWrap}>
        <Button disabled={saving} onClick={handleSave} tone={isExpense ? 'red' : 'mint'}>
          {saving
            ? 'Menyimpan...'
            : offline
              ? 'Simpan di perangkat'
              : mode === 'edit'
                ? 'Simpan koreksi'
                : isExpense
                  ? 'Simpan pengeluaran'
                  : 'Simpan setoran'}
        </Button>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  payerBlock: {
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 4,
  },
  payerLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.muted,
  },
  payerName: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primary,
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    backgroundColor: Palette.white,
    paddingHorizontal: 16,
  },
  amountBoxDeposit: {
    minHeight: 84,
    borderColor: Palette.primaryBright,
  },
  amountBoxExpense: {
    minHeight: 58,
    borderColor: Palette.border,
  },
  rpPrefix: {
    fontSize: 18,
    color: Palette.muted,
    fontWeight: '700',
  },
  amountInput: {
    flex: 1,
    fontWeight: '700',
    color: Palette.ink,
    paddingVertical: 8,
  },
  amountInputDeposit: {
    fontSize: 32,
  },
  amountInputExpense: {
    fontSize: 24,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  colItem: {
    flex: 1,
    minWidth: 0,
  },
  splitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  splitHeaderLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.muted,
  },
  splitList: {
    gap: 6,
  },
  splitRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  splitCheckArea: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.white,
  },
  checkboxChecked: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  splitMemberName: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
    flex: 1,
  },
  customShareInput: {
    minHeight: 40,
    width: 108,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 8,
    textAlign: 'right',
    fontSize: 14,
    color: Palette.ink,
    backgroundColor: Palette.white,
  },
  equalShareText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
  },
  submitWrap: {
    marginTop: 8,
  },
});
