import { buildPersonalInfoForSave } from '@/src/services/personalInfoForSave';

describe('buildPersonalInfoForSave', () => {
  it('omits jobTitle when it is undefined', () => {
    const result = buildPersonalInfoForSave({ nameJa: '山田太郎', nameEn: 'Taro Yamada' });
    expect(result).not.toHaveProperty('jobTitle');
    expect(result).toEqual({ nameJa: '山田太郎', nameEn: 'Taro Yamada' });
  });

  it('omits jobTitle when it is an empty string', () => {
    const result = buildPersonalInfoForSave({ nameJa: '山田太郎', nameEn: 'Taro Yamada', jobTitle: '' });
    expect(result).not.toHaveProperty('jobTitle');
  });

  it('includes jobTitle when it is selected', () => {
    const result = buildPersonalInfoForSave({ nameJa: '山田太郎', nameEn: 'Taro Yamada', jobTitle: 'Engineer' });
    expect(result).toEqual({ nameJa: '山田太郎', nameEn: 'Taro Yamada', jobTitle: 'Engineer' });
  });

  it('always excludes profileImage', () => {
    const result = buildPersonalInfoForSave({
      nameJa: '山田太郎',
      nameEn: 'Taro Yamada',
      profileImage: 'profile/abc.jpg',
      jobTitle: 'Engineer',
    });
    expect(result).not.toHaveProperty('profileImage');
  });
});
