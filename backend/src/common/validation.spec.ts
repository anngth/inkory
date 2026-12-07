import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ClapDto } from '../claps/dto';
import { CreateArticleDto } from '../articles/dto/create-article.dto';
import { RegisterDto } from '../auth/dto/register.dto';
import { escapeLike } from '../articles/articles.service';

describe('escapeLike', () => {
  it('escapes LIKE wildcards and backslashes', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
    expect(escapeLike('plain')).toBe('plain');
  });
});

const errorsFor = async (cls: any, plain: object) =>
  validate(plainToInstance(cls, plain), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });

describe('DTO validation', () => {
  it.each([[-100], [0], [51], [1.5], ['5']])('rejects clap count %p', async c => {
    expect((await errorsFor(ClapDto, { count: c })).length).toBeGreaterThan(0);
  });

  it('accepts valid and empty clap bodies', async () => {
    expect(await errorsFor(ClapDto, { count: 3 })).toHaveLength(0);
    expect(await errorsFor(ClapDto, {})).toHaveLength(0);
  });

  it('rejects non-string, empty, too many or too long tags', async () => {
    const base = { title: 't', content: 'c' };
    for (const tags of [[1], [''], Array(11).fill('a'), ['x'.repeat(51)]]) {
      expect((await errorsFor(CreateArticleDto, { ...base, tags })).length).toBeGreaterThan(0);
    }
    expect(await errorsFor(CreateArticleDto, { ...base, tags: ['ok'] })).toHaveLength(0);
  });

  it('rejects passwords longer than 72 chars on register', async () => {
    const body = { email: 'a@b.co', username: 'u', password: 'x'.repeat(73) };
    expect((await errorsFor(RegisterDto, body)).length).toBeGreaterThan(0);
  });
});
