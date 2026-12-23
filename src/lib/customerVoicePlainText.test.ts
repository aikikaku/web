import { describe, expect, it } from 'vitest';
import { customerVoicePlainText } from './customerVoicePlainText';

describe('customerVoicePlainText', () => {
  it('タグを除き、&quot; を引用符に戻す', () => {
    expect(customerVoicePlainText('<p>&quot;売り手、買い手の立場に立って接してくれる&quot;</p>')).toBe(
      '"売り手、買い手の立場に立って接してくれる"',
    );
  });

  it('&amp; を & に戻す', () => {
    expect(customerVoicePlainText('<p>土地 &amp; 建物</p>')).toBe('土地 & 建物');
  });

  it('&amp; は最後に戻すので、&amp;quot; は &quot; のまま残る', () => {
    expect(customerVoicePlainText('&amp;quot;売り手&amp;quot;')).toBe('&quot;売り手&quot;');
  });

  it('&#39;・&apos;・&lt;・&gt;・&nbsp; も戻す', () => {
    expect(customerVoicePlainText('A&#39;s &apos;quote&apos; &lt;b&gt; &nbsp; C')).toBe("A's 'quote' <b>   C");
  });
});
