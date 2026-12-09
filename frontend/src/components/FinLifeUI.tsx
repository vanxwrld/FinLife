import { Feather, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { Gradients, Palette, Radius, Tones, type Tone } from '@/constants/theme';
import type { Group, GroupStats, NoticeIconKey } from '@/types/finlife';
import { dateAt, initials, localTime, money } from '@/utils/format';

export function Panel({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function HeroCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <LinearGradient
      colors={Gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.heroCard, style]}>
      <View pointerEvents="none" style={styles.heroBubble} />
      {children}
    </LinearGradient>
  );
}

export function Button({
  children,
  onClick,
  tone = 'primary',
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: 'primary' | 'soft' | 'mint' | 'red';
  disabled?: boolean;
}) {
  const textColor =
    tone === 'primary'
      ? Palette.white
      : tone === 'mint'
        ? Palette.mintDarkText
        : tone === 'red'
          ? Palette.white
          : Tones.blue.fg;

  const content = (
    <Text style={[styles.buttonText, { color: textColor }]}>{children}</Text>
  );

  if (tone === 'primary' || tone === 'mint') {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onClick}
        style={({ pressed }) => [
          styles.buttonOuter,
          disabled && styles.disabled,
          pressed && !disabled && styles.pressed,
        ]}>
        <LinearGradient
          colors={tone === 'primary' ? Gradients.primary : Gradients.mint}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.buttonInner}>
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onClick}
      style={({ pressed }) => [
        styles.buttonOuter,
        styles.buttonInner,
        {
          backgroundColor: tone === 'red' ? Palette.redButton : Tones.blue.bg,
        },
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      {content}
    </Pressable>
  );
}

export function TextLink({
  text,
  onPress,
}: {
  text: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}>
      <Text style={styles.linkText}>{text}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

export function InputBox({
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize = 'sentences',
  multiline = false,
  maxLength,
  style,
  inputStyle,
  editable = true,
}: {
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  multiline?: boolean;
  maxLength?: number;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  editable?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Palette.navMuted}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      multiline={multiline}
      maxLength={maxLength}
      editable={editable}
      textAlignVertical={multiline ? 'top' : 'center'}
      style={[styles.input, multiline && styles.inputMultiline, style, inputStyle]}
    />
  );
}

export function PasswordInput({
  label = 'Kata sandi',
  placeholder = 'Minimal 8 karakter',
  value,
  onChangeText,
}: {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
}) {
  const [show, setShow] = useState(false);

  return (
    <Field label={label}>
      <View style={styles.passwordWrap}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Palette.navMuted}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.passwordInput}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={show ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
          onPress={() => setShow((prev) => !prev)}
          style={styles.passwordToggle}>
          <Text style={styles.passwordToggleText}>{show ? 'Tutup' : 'Lihat'}</Text>
        </Pressable>
      </View>
    </Field>
  );
}

export function Avatar({
  name,
  tone = 'blue',
  size = 40,
  fontSize = 12,
}: {
  name: string;
  tone?: Tone;
  size?: number;
  fontSize?: number;
}) {
  const colors = Tones[tone];
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          backgroundColor: colors.bg,
        },
      ]}>
      <Text style={[styles.avatarText, { color: colors.fg, fontSize }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

export type SemanticIcon =
  | NoticeIconKey
  | 'deposit-action'
  | 'expense-action'
  | 'history-action'
  | 'invite-action'
  | 'deleted'
  | 'offline'
  | 'online'
  | 'synced'
  | 'pending';

export function AppIcon({
  name,
  size = 18,
  color,
}: {
  name: SemanticIcon;
  size?: number;
  color?: string;
}) {
  switch (name) {
    case 'deposit-action':
    case 'deposit':
      return <Feather name="arrow-down" size={size} color={color ?? '#12B886'} />;
    case 'expense-action':
    case 'expense':
      return <Feather name="arrow-up" size={size} color={color ?? '#EF4444'} />;
    case 'history-action':
      return <Feather name="clock" size={size} color={color ?? '#2F4BD8'} />;
    case 'invite-action':
    case 'invite':
      return <Feather name="user-plus" size={size} color={color ?? '#F59E0B'} />;
    case 'remind':
      return <Feather name="alert-triangle" size={size} color={color ?? '#F59E0B'} />;
    case 'edit':
      return <Feather name="edit-2" size={size} color={color ?? '#8B5CF6'} />;
    case 'deleted':
      return <Feather name="x" size={size} color={color ?? '#9CA3AF'} />;
    case 'offline':
      return <Ionicons name="cloud-offline-outline" size={size} color={color ?? '#F59E0B'} />;
    case 'online':
      return <Feather name="wifi" size={size} color={color ?? '#2F4BD8'} />;
    case 'synced':
      return <Ionicons name="cloud-done-outline" size={size} color={color ?? '#12B886'} />;
    case 'pending':
      return <Feather name="clock" size={size} color={color ?? '#F59E0B'} />;
  }
}

export function IconTile({
  icon,
  tone = 'blue',
  size = 44,
}: {
  icon: SemanticIcon;
  tone?: Tone;
  size?: number;
}) {
  const colors = Tones[tone];
  return (
    <View
      style={[
        styles.iconTile,
        {
          width: size,
          height: size,
          backgroundColor: colors.bg,
        },
      ]}>
      <AppIcon name={icon} size={Math.round(size * 0.42)} color={colors.fg} />
    </View>
  );
}

export function Badge({
  children,
  tone = 'blue',
}: {
  children: ReactNode;
  tone?: Tone;
}) {
  const colors = Tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.badgeText, { color: colors.fg }]}>{children}</Text>
    </View>
  );
}

export function Row({
  title,
  detail,
  end,
  icon,
  action,
  dim = false,
}: {
  title: ReactNode;
  detail?: ReactNode;
  end?: ReactNode;
  icon?: ReactNode;
  action?: () => void;
  dim?: boolean;
}) {
  const content = (
    <>
      {icon}
      <View style={styles.rowBody}>
        <Text style={[styles.rowTitle, dim && styles.rowTitleDim]}>{title}</Text>
        {detail ? (
          typeof detail === 'string' ? (
            <Text style={styles.rowDetail}>{detail}</Text>
          ) : (
            <View style={styles.rowDetailWrap}>{detail}</View>
          )
        ) : null}
      </View>
      {end ? <View style={styles.rowEnd}>{end}</View> : null}
    </>
  );

  if (action) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={action}
        style={({ pressed }) => [
          styles.panel,
          styles.row,
          dim && styles.rowDim,
          pressed && styles.rowPressed,
        ]}>
        {content}
      </Pressable>
    );
  }

  return <View style={[styles.panel, styles.row, dim && styles.rowDim]}>{content}</View>;
}

export function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <View style={[styles.panel, styles.detailsCard]}>
      {rows.map(([label, value], index) => (
        <View
          key={label}
          style={[styles.detailsRow, index > 0 && styles.detailsRowBorder]}>
          <Text style={styles.detailsLabel}>{label}</Text>
          <View style={styles.detailsValueWrap}>
            {typeof value === 'string' || typeof value === 'number' ? (
              <Text style={styles.detailsValue}>{value}</Text>
            ) : (
              value
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

export function Banner({
  children,
  tone = 'blue',
  onClick,
  icon,
}: {
  children: ReactNode;
  tone?: Tone;
  onClick?: () => void;
  icon?: SemanticIcon;
}) {
  const colors = Tones[tone];
  const inner = (
    <>
      {icon && <AppIcon name={icon} size={17} color={colors.fg} />}
      <Text style={[styles.bannerText, { color: colors.fg }]}>{children}</Text>
      {onClick && <Feather name="chevron-right" size={16} color={colors.fg} />}
    </>
  );

  if (onClick) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onClick}
        style={({ pressed }) => [
          styles.banner,
          { backgroundColor: colors.bg },
          pressed && styles.pressed,
        ]}>
        {inner}
      </Pressable>
    );
  }

  return (
    <View style={[styles.banner, { backgroundColor: colors.bg }]}>{inner}</View>
  );
}

export function Segments({
  choices,
  value,
  change,
}: {
  choices: string[];
  value: string;
  change: (value: string) => void;
}) {
  return (
    <View style={styles.segments}>
      {choices.map((choice) => {
        const active = value === choice;
        if (active) {
          return (
            <Pressable
              key={choice}
              accessibilityRole="button"
              accessibilityState={{ selected: true }}
              onPress={() => change(choice)}
              style={styles.segmentActiveOuter}>
              <LinearGradient
                colors={Gradients.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.segmentActiveInner}>
                <Text style={styles.segmentActiveText}>{choice}</Text>
              </LinearGradient>
            </Pressable>
          );
        }
        return (
          <Pressable
            key={choice}
            accessibilityRole="button"
            accessibilityState={{ selected: false }}
            onPress={() => change(choice)}
            style={({ pressed }) => [
              styles.segmentInactive,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.segmentInactiveText}>{choice}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function FinishHero({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: ReactNode;
}) {
  return (
    <View style={styles.finishHero}>
      <View style={styles.finishOuterCircle}>
        <View style={styles.finishInnerCircle}>
          <Feather name="check" size={28} color={Palette.white} />
        </View>
      </View>
      <Text style={styles.finishTitle}>{title}</Text>
      {subtitle ? (
        typeof subtitle === 'string' ? (
          <Text style={styles.mutedTextCenter}>{subtitle}</Text>
        ) : (
          subtitle
        )
      ) : null}
    </View>
  );
}

export function ErrorAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={styles.errorAlert}>
      <Text style={styles.errorAlertText}>{message}</Text>
    </View>
  );
}

export function MemberStatusBadge({ balance }: { balance: number }) {
  return (
    <Badge tone={balance < 0 ? 'amber' : balance === 0 ? 'mint' : 'blue'}>
      {balance === 0 ? 'Pas' : `${balance < 0 ? 'Kurang' : 'Lebih'} ${money(Math.abs(balance))}`}
    </Badge>
  );
}

export function StatBoxes({ stats }: { stats: GroupStats }) {
  const items = [
    { label: 'Total setoran', value: stats.deposited, color: Palette.mintText },
    { label: 'Pengeluaran', value: stats.spent, color: Palette.redText },
    {
      label: 'Kewajiban',
      value: stats.members.reduce((s, m) => s + m.due, 0),
      color: Palette.ink,
    },
    { label: 'Saldo kas', value: stats.balance, color: Palette.primary },
  ];

  return (
    <View style={styles.statGrid}>
      {items.map((item) => (
        <View key={item.label} style={[styles.panel, styles.statBox]}>
          <Text style={styles.mutedLabel}>{item.label}</Text>
          <Text style={[styles.statValue, { color: item.color }]}>
            {money(item.value)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function SyncStatusPill({
  offline,
  pendingCount,
  lastSync,
  onPress,
}: {
  offline: boolean;
  pendingCount: number;
  lastSync: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.syncPill, pressed && styles.pressed]}>
      <AppIcon
        name={offline ? 'online' : 'synced'}
        size={13}
        color={offline ? Palette.amberText : Palette.mintText}
      />
      <Text
        style={[
          styles.syncPillText,
          { color: offline ? Palette.amberText : Palette.mintText },
        ]}>
        {offline
          ? `Mode offline · ${pendingCount} menunggu`
          : lastSync
            ? `Tersinkron · ${localTime(lastSync)}`
            : 'Terhubung ke Supabase'}
      </Text>
    </Pressable>
  );
}

export function QuickActions({
  includeInvite,
  onDeposit,
  onExpense,
  onHistory,
  onInvite,
}: {
  includeInvite: boolean;
  onDeposit: () => void;
  onExpense: () => void;
  onHistory: () => void;
  onInvite?: () => void;
}) {
  const items: {
    label: string;
    icon: SemanticIcon;
    tone: Tone;
    onPress: () => void;
  }[] = [
    { label: 'Setoran', icon: 'deposit-action', tone: 'mint', onPress: onDeposit },
    { label: 'Biaya', icon: 'expense-action', tone: 'red', onPress: onExpense },
    { label: 'Riwayat', icon: 'history-action', tone: 'blue', onPress: onHistory },
    ...(includeInvite && onInvite
      ? [{ label: 'Undang', icon: 'invite-action' as SemanticIcon, tone: 'amber' as Tone, onPress: onInvite }]
      : []),
  ];

  return (
    <View style={[styles.panel, styles.actionsCard]}>
      {items.map((item) => (
        <Pressable
          key={item.label}
          accessibilityRole="button"
          onPress={item.onPress}
          style={({ pressed }) => [styles.actionItem, pressed && styles.pressed]}>
          <IconTile icon={item.icon} tone={item.tone} size={52} />
          <Text style={styles.actionLabel}>{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function GroupPicker({
  groups,
  selectedGroup,
  onSelect,
}: {
  groups: Group[];
  selectedGroup: Group;
  onSelect: (g: Group) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ganti grup"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.panel, styles.pickerRow, pressed && styles.pressed]}>
        <Avatar name={selectedGroup.name} size={32} fontSize={11} />
        <Text style={styles.pickerTitle} numberOfLines={1}>
          {selectedGroup.name}
        </Text>
        <Text style={styles.pickerAction}>Ganti</Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Grup</Text>
              <Pressable onPress={() => setOpen(false)} style={styles.modalClose}>
                <Feather name="x" size={20} color={Palette.ink} />
              </Pressable>
            </View>
            <ScrollView style={styles.modalList}>
              {groups.map((g) => {
                const active = g.id === selectedGroup.id;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => {
                      onSelect(g);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.modalOption,
                      active && styles.modalOptionActive,
                      pressed && styles.pressed,
                    ]}>
                    <Avatar name={g.name} size={34} fontSize={11} />
                    <View style={styles.modalOptionBody}>
                      <Text style={styles.modalOptionName}>{g.name}</Text>
                      <Text style={styles.mutedLabel}>{g.members.length} anggota</Text>
                    </View>
                    {active && <Feather name="check" size={18} color={Palette.primary} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export function MemberPicker({
  members,
  value,
  onSelect,
}: {
  members: string[];
  value: string;
  onSelect: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Pilih pembayar"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.input, styles.selectInput, pressed && styles.pressed]}>
        <Text style={styles.selectInputText} numberOfLines={1}>
          {value}
        </Text>
        <Feather name="chevron-down" size={16} color={Palette.muted} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Dibayar oleh</Text>
              <Pressable onPress={() => setOpen(false)} style={styles.modalClose}>
                <Feather name="x" size={20} color={Palette.ink} />
              </Pressable>
            </View>
            <ScrollView style={styles.modalList}>
              {members.map((name) => {
                const active = name === value;
                return (
                  <Pressable
                    key={name}
                    onPress={() => {
                      onSelect(name);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.modalOption,
                      active && styles.modalOptionActive,
                      pressed && styles.pressed,
                    ]}>
                    <Avatar name={name} size={32} fontSize={11} />
                    <Text style={[styles.modalOptionName, styles.modalOptionBody]}>{name}</Text>
                    {active && <Feather name="check" size={18} color={Palette.primary} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export function DatePickerField({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const today = dateAt(0);
  const yesterday = dateAt(1);

  return (
    <View style={styles.dateWrap}>
      <InputBox
        value={value}
        onChangeText={onChange}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
        autoCapitalize="none"
        maxLength={10}
      />
      <View style={styles.dateQuickRow}>
        <Pressable
          onPress={() => onChange(today)}
          style={[styles.dateChip, value === today && styles.dateChipActive]}>
          <Text style={[styles.dateChipText, value === today && styles.dateChipTextActive]}>
            Hari ini
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onChange(yesterday)}
          style={[styles.dateChip, value === yesterday && styles.dateChipActive]}>
          <Text style={[styles.dateChipText, value === yesterday && styles.dateChipTextActive]}>
            Kemarin
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: Radius.panel,
    backgroundColor: Palette.white,
  },
  heroCard: {
    borderRadius: Radius.cardLg,
    paddingHorizontal: 22,
    paddingVertical: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heroBubble: {
    position: 'absolute',
    top: -56,
    right: -32,
    width: 160,
    height: 160,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  buttonOuter: {
    borderRadius: Radius.pill,
    overflow: 'hidden',
    width: '100%',
  },
  buttonInner: {
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.58,
  },
  pressed: {
    opacity: 0.78,
  },
  linkBtn: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.primary,
  },
  fieldWrap: {
    gap: 6,
    minWidth: 0,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.muted,
    paddingHorizontal: 4,
  },
  input: {
    minHeight: 46,
    width: '100%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.white,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: Palette.ink,
  },
  inputMultiline: {
    minHeight: 96,
    paddingTop: 12,
  },
  passwordWrap: {
    minHeight: 46,
    width: '100%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.white,
    paddingLeft: 16,
    paddingRight: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    minHeight: 44,
    fontSize: 15,
    color: Palette.ink,
  },
  passwordToggle: {
    minHeight: 44,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  passwordToggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.primary,
  },
  avatar: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontWeight: '700',
  },
  iconTile: {
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  row: {
    minHeight: 54,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowDim: {
    backgroundColor: Tones.gray.bg,
  },
  rowPressed: {
    backgroundColor: '#fafaff',
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
  },
  rowTitleDim: {
    color: Tones.gray.fg,
  },
  rowDetail: {
    marginTop: 2,
    fontSize: 13,
    color: Palette.muted,
  },
  rowDetailWrap: {
    marginTop: 3,
  },
  rowEnd: {
    maxWidth: '47%',
    flexShrink: 0,
    alignItems: 'flex-end',
  },
  detailsCard: {
    paddingHorizontal: 20,
    paddingVertical: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 11,
  },
  detailsRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Palette.divider,
  },
  detailsLabel: {
    fontSize: 14,
    color: Palette.muted,
  },
  detailsValueWrap: {
    flex: 1,
    alignItems: 'flex-end',
  },
  detailsValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
    textAlign: 'right',
  },
  banner: {
    minHeight: 44,
    width: '100%',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  segments: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  segmentActiveOuter: {
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  segmentActiveInner: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentActiveText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.white,
  },
  segmentInactive: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.borderLight,
    backgroundColor: Palette.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentInactiveText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.muted,
  },
  finishHero: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 20,
  },
  finishOuterCircle: {
    width: 88,
    height: 88,
    borderRadius: 999,
    backgroundColor: Tones.mint.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishInnerCircle: {
    width: 60,
    height: 60,
    borderRadius: 999,
    backgroundColor: Palette.mintSolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Palette.ink,
    textAlign: 'center',
  },
  mutedTextCenter: {
    fontSize: 14,
    color: Palette.muted,
    textAlign: 'center',
  },
  errorAlert: {
    borderRadius: Radius.md,
    backgroundColor: Palette.errorBg,
    padding: 12,
  },
  errorAlertText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.errorText,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statBox: {
    width: '48.8%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 2,
  },
  mutedLabel: {
    fontSize: 13,
    color: Palette.muted,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  syncPill: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  syncPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionsCard: {
    flexDirection: 'row',
    padding: 8,
    gap: 4,
  },
  actionItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.muted,
  },
  pickerRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pickerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Palette.ink,
  },
  pickerAction: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primary,
  },
  selectInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectInputText: {
    flex: 1,
    fontSize: 15,
    color: Palette.ink,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 23, 43, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Palette.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 28,
    maxHeight: '65%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.ink,
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.bgApp,
  },
  modalList: {
    maxHeight: 320,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: Radius.lg,
  },
  modalOptionActive: {
    backgroundColor: Tones.blue.bg,
  },
  modalOptionBody: {
    flex: 1,
  },
  modalOptionName: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.ink,
  },
  dateWrap: {
    gap: 6,
  },
  dateQuickRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dateChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.borderLight,
  },
  dateChipActive: {
    backgroundColor: Tones.blue.bg,
    borderColor: Palette.primary,
  },
  dateChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.muted,
  },
  dateChipTextActive: {
    color: Palette.primary,
  },
});
