import { PersonalInfo } from '@/src/types/card';

export type PersonalInfoForSave = Pick<PersonalInfo, 'nameJa' | 'nameEn'> & {
  jobTitle?: string;
};

/**
 * 保存メタ(Firestore へ送る personalInfo)を組み立てる。
 * - profileImage は端末内パス(相対)のため常に除外する(requirements.md §4.1)
 * - jobTitle が未選択(undefined・空文字)のときはキー自体を含めない。
 *   undefined をそのまま setDoc に渡すと Firestore JS SDK が拒否するため(P-017)
 */
export function buildPersonalInfoForSave(personalInfo: PersonalInfo): PersonalInfoForSave {
  const { nameJa, nameEn, jobTitle } = personalInfo;
  if (jobTitle) {
    return { nameJa, nameEn, jobTitle };
  }
  return { nameJa, nameEn };
}
