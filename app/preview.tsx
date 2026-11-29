import { View, Text, Pressable, Alert, ScrollView } from 'react-native';
import { useRef, useState, useEffect } from 'react';
import ViewShot, { captureRef } from 'react-native-view-shot';
import QRCode from 'react-native-qrcode-svg';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system/legacy';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import CardPreview from '@/components/CardPreview';
import { useCardStore } from '@/src/store/cardStore';
import { saveCardImagesAndMeta } from '@/src/services/storage';
import { ImageTooLargeError } from '@/src/services/cardImage';
import { buildPersonalInfoForSave } from '@/src/services/personalInfoForSave';
// Dynamic Links 非推奨のため、Firebase Hosting のURLを直接QR化します
import { ensureAnonymousAuth } from '@/src/services/firebase';
import { setSavedCardMeta, getSavedCardMeta } from '@/src/services/saved';
import Constants from 'expo-constants';

// 1ユーザー1枚: uidをそのままcardIdに

export default function PreviewScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { draft } = useCardStore();
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const frontRef = useRef<ViewShot>(null);
  const backRef = useRef<ViewShot>(null);

  // アプリ再起動時など、保存済みの名刺からQRコードを復元
  useEffect(() => {
    (async () => {
      try {
        const saved = await getSavedCardMeta();
        if (saved?.shortUrl) {
          setShortUrl(saved.shortUrl);
        }
      } catch (e) {
        console.warn('[Preview] 保存済みQRコードの読み込みに失敗しました', e);
      }
    })();
  }, []);

  const onSaveFirebase = async () => {
    if (!draft.templateId || !draft.orientation) {
      Alert.alert(t('preview.alerts.errorTitle'), t('preview.alerts.noTemplate'));
      return;
    }
    try {
      setSaving(true);
      console.log('[保存開始] ViewShotでキャプチャ中...');
      
      // ViewShot returns pure base64 (without data url prefix).
      // The uploader side converts it to data URL safely, so base64 here is OK.
      // ViewShot インスタンスの .capture() は引数を無視するため、モジュール関数 captureRef に
      // 明示オプションを渡して JPEG(§4.3 決定値)でキャプチャする。
      const frontBase64 = await captureRef(frontRef, { format: 'jpg', quality: 0.8, result: 'base64' });
      const backBase64 = await captureRef(backRef, { format: 'jpg', quality: 0.8, result: 'base64' });
      
      if (!frontBase64 || !backBase64) {
        console.error('[エラー] キャプチャ失敗');
        throw new Error(t('preview.alerts.captureFailed'));
      }
      console.log('[成功] 画像キャプチャ完了');
      
      console.log('[認証開始] Firebase匿名認証中...');
      const uid = await ensureAnonymousAuth();
      console.log('[認証成功] uid:', uid);
      
      const cardId = uid;
      const hostingDomain = (Constants.expoConfig?.extra as any)?.dynamicLinks?.domain || '';
      const deep = `${String(hostingDomain).replace(/\/$/, '')}/c/${cardId}`;
      const short = deep;
      console.log('[URL生成] 短縮URL:', short);
      
      setShortUrl(deep);
      
      console.log('[アップロード開始] Firebaseに画像とメタデータを保存中...');
      const saved = await saveCardImagesAndMeta({
        frontBase64,
        backBase64,
        meta: {
          cardId,
          templateId: draft.templateId,
          orientation: draft.orientation,
          cardName: 'My Card',
          shortUrl: short,
          qrCodeData: short,
          // profileImage は端末内パス(相対)のため送信しない(requirements.md §4.1)。
          // jobTitle 未選択時はキー自体を含めない(P-017)
          personalInfo: buildPersonalInfoForSave(draft.personalInfo),
          socialLinks: draft.socialLinks,
          techStack: draft.techStack,
          careerPortfolio: draft.careerPortfolio,
          portfolioLinks: (draft.portfolioLinks || []).filter((url) => url.trim() !== ''),
        },
      });
      console.log('[アップロード成功] メタデータ:', saved);
      
      await setSavedCardMeta(saved);
      console.log('[保存完了] ローカルストレージに保存完了');
      
      Alert.alert(t('preview.alerts.savedTitle'), t('preview.alerts.savedMessage'));
    } catch (e: any) {
      console.error('[保存エラー]', e);
      console.error('[エラー詳細] name:', e.name);
      console.error('[エラー詳細] message:', e.message);
      console.error('[エラー詳細] stack:', e.stack);
      if (e instanceof ImageTooLargeError) {
        Alert.alert(t('preview.alerts.errorTitle'), t('preview.alerts.imageTooLarge'));
      } else {
        Alert.alert(t('preview.alerts.errorTitle'), `Firebase: Error (${e.code || e.name}).\n${e.message}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const onSaveToAlbum = async () => {
    try {
      // 写真の追加(保存)だけを求める(requirements.md §7.3・2026-11-28 決定)。
      // writeOnly=true は iOS で PHAccessLevel.addOnly になり、
      // NSPhotoLibraryAddUsageDescription のダイアログになる。
      const { status } = await MediaLibrary.requestPermissionsAsync(true);
      if (status !== 'granted') {
        Alert.alert(t('preview.alerts.permissionErrorTitle'), t('preview.alerts.permissionErrorMessage'));
        return;
      }

      // 表・裏を base64 PNG としてキャプチャ(モジュール関数 captureRef に明示オプションを渡す)
      const frontBase64 = await captureRef(frontRef, {
        result: 'base64',
        format: 'png',
        quality: 1,
      });
      const backBase64 = await captureRef(backRef, {
        result: 'base64',
        format: 'png',
        quality: 1,
      });

      if (!frontBase64 && !backBase64) {
        Alert.alert(t('preview.alerts.errorTitle'), t('preview.alerts.captureFailedAlbum'));
        return;
      }

      const tasks: Promise<any>[] = [];

      if (frontBase64) {
        const frontPath = `${FileSystem.cacheDirectory}card_front_${Date.now()}.png`;
        await FileSystem.writeAsStringAsync(frontPath, frontBase64, {
          encoding: 'base64',
        });
        tasks.push(MediaLibrary.saveToLibraryAsync(frontPath));
      }

      if (backBase64) {
        const backPath = `${FileSystem.cacheDirectory}card_back_${Date.now()}.png`;
        await FileSystem.writeAsStringAsync(backPath, backBase64, {
          encoding: 'base64',
        });
        tasks.push(MediaLibrary.saveToLibraryAsync(backPath));
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
      }

      Alert.alert(t('preview.alerts.albumSavedTitle'), t('preview.alerts.albumSavedMessage'));
    } catch (e) {
      console.error('[アルバム保存エラー]', e);
      Alert.alert(t('preview.alerts.errorTitle'), t('preview.alerts.albumSaveFailed'));
    }
  };

  // 共有ボタンは削除（QRは保存後に生成）

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#fff' }}
      contentContainerStyle={{ padding: 16 }}
    >
      <Text style={{ fontSize: 18, fontWeight: '700', color: '#000' }}>{t('preview.title')}</Text>

      <View style={{ alignItems: 'center', marginTop: 12 }}>
        {shortUrl ? <QRCode value={shortUrl} size={200} /> : <View style={{ width: 200, height: 200, backgroundColor: '#eee' }} />}
        <Text style={{ marginTop: 8 }}>{t('preview.qrDescription')}</Text>
      </View>

      {/* 編集ボタンをQRの下に配置し、テンプレート選択へ */}
      <Pressable onPress={() => router.replace('/templates')} style={{ marginTop: 12, backgroundColor: '#90a4ae', padding: 14, borderRadius: 10 }}>
        <Text style={{ textAlign: 'center', color: '#fff' }}>{t('preview.edit')}</Text>
      </Pressable>

      <Text style={{ marginTop: 12, fontWeight: '700', color: '#000' }}>{t('preview.front')}</Text>
      <ViewShot
        ref={frontRef}
        options={{ format: 'png', quality: 1, result: 'base64' }}
        style={{ alignItems: 'center', marginTop: 8 }}
      >
        {/* 名刺の周りに薄い影を付けてカード境界をわかりやすくする */}
        <View
          style={{
            padding: 8,
            borderRadius: 16,
            backgroundColor: '#fff',
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          <CardPreview side="front" />
        </View>
      </ViewShot>

      <Text style={{ marginTop: 24, fontWeight: '700', color: '#000' }}>{t('preview.back')}</Text>
      <ViewShot
        ref={backRef}
        options={{ format: 'png', quality: 1, result: 'base64' }}
        style={{ alignItems: 'center', marginTop: 8 }}
      >
        <View
          style={{
            padding: 8,
            borderRadius: 16,
            backgroundColor: '#fff',
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          <CardPreview side="back" />
        </View>
      </ViewShot>

      {/* 保存ボタンの順番：上にFirebase保存（→QR生成）、下にスマホ保存 */}
      <Pressable onPress={onSaveFirebase} disabled={saving} style={{ marginTop: 24, backgroundColor: '#43a047', padding: 14, borderRadius: 10 }}>
        <Text style={{ textAlign: 'center', color: '#fff' }}>{saving ? t('preview.saving') : t('preview.save')}</Text>
        </Pressable>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
        <Pressable onPress={onSaveToAlbum} style={{ flex: 1, backgroundColor: '#1e88e5', padding: 14, borderRadius: 10 }}>
          <Text style={{ textAlign: 'center', color: '#fff' }}>{t('preview.saveToAlbum')}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}


