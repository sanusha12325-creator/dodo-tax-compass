import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Info, RefreshCw } from "lucide-react";
import { useLanguage } from "@/lib/language";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { BRACKETS_2027, marginalTax2027, progressiveTax2027, topRate2027, NON_RESIDENT_DIVIDEND_RATE_2027 } from "@/lib/tax2027";

type Residency = "russia" | "kazakhstan" | "other";
type Operation = "conversion" | "dividends";
const REGISTRATION_FEE = 100;

export default function Tax2027() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const ru = lang === "ru";
  const tr = (r: string, e: string) => (ru ? r : e);

  const [residency, setResidency] = useState<Residency>("russia");
  const [operation, setOperation] = useState<Operation>("conversion");
  const [salary, setSalary] = useState(0);
  const [strike, setStrike] = useState(0.01);
  const [count, setCount] = useState(0);
  const [fair, setFair] = useState(0);
  const [rate, setRate] = useState(100);
  const [loadingRate, setLoadingRate] = useState(false);
  const [dividends, setDividends] = useState(0);
  const [divWithSalary, setDivWithSalary] = useState(false);
  const [kzCert, setKzCert] = useState(false);

  const fetchRate = () => {
    setLoadingRate(true);
    fetch("https://www.cbr-xml-daily.ru/daily_json.js")
      .then(r => r.json())
      .then(d => { const v = d.Valute?.USD?.Value; if (v) setRate(Math.round(v * 100) / 100); })
      .catch(() => {})
      .finally(() => setLoadingRate(false));
  };
  useEffect(fetchRate, []);

  const fmt = (v: number, c: "RUB" | "USD" = "RUB") =>
    new Intl.NumberFormat(ru ? "ru-RU" : "en-US", { style: "currency", currency: c, maximumFractionDigits: c === "USD" ? 2 : 0, minimumFractionDigits: c === "USD" ? 2 : 0 }).format(v);
  const pct = (r: number) => `${Math.round(r * 100)}%`;

  const num = (set: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => set(Number(e.target.value));

  const salaryTax = progressiveTax2027(salary);
  const showSalary = residency === "russia";

  const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
    <div className={`flex justify-between gap-4 text-sm ${bold ? "font-semibold text-foreground pt-2 border-t" : "text-muted-foreground"}`}>
      <span>{label}</span><span className="text-foreground">{value}</span>
    </div>
  );

  const renderConversion = () => {
    const K = strike * rate * count;
    const L = REGISTRATION_FEE * rate;
    const M = fair * rate * count * 0.8;
    const N = Math.max(0, M - (K + L));
    if (!(count > 0 && fair > 0)) return null;

    if (residency === "kazakhstan") {
      return <Alert><Info className="h-4 w-4" /><AlertDescription>{tr("ИПН 0% (льгота МФЦА) — налог на конвертацию не возникает. Расходы: ", "IIT 0% (AIFC exemption) — no conversion tax. Costs: ")}{fmt(K + L)}</AlertDescription></Alert>;
    }
    if (residency === "other") {
      return <Alert><Info className="h-4 w-4" /><AlertDescription>{tr("Налогообложение зависит от законодательства вашей страны. Потенциальная налоговая база: ", "Taxation depends on your country's law. Potential tax base: ")}{fmt(N)}</AlertDescription></Alert>;
    }
    const tax = marginalTax2027(salary, N);
    const total = salary + N;
    return (
      <div className="space-y-4">
        <div className="p-6 rounded-xl gradient-primary text-primary-foreground shadow-lg">
          <p className="text-sm opacity-90 mb-1">{tr("НДФЛ с материальной выгоды", "PIT on material benefit")}</p>
          <p className="text-4xl font-bold">{fmt(tax)}</p>
          <p className="text-xs opacity-75 mt-2">{tr("Эффективная ставка на выгоду", "Effective rate on benefit")}: {N > 0 ? (tax / N * 100).toFixed(1) : "0"}% · {tr("макс. ставка", "top rate")} {pct(topRate2027(total))}</p>
          <p className="text-xs opacity-60 mt-1">{tr("НДФЛ, прогрессивная шкала 13–22% (выгода + зарплата)", "PIT, progressive scale 13–22% (benefit + salary)")}</p>
        </div>
        <div className="p-4 rounded-lg bg-muted/50 border space-y-2">
          <Row label={`K — ${tr("цена исполнения", "exercise price")}`} value={fmt(K)} />
          <Row label={`L — ${tr("регистрация", "registration")}`} value={fmt(L)} />
          <Row label={`M — ${tr("рыночная стоимость −20%", "market value −20%")}`} value={fmt(M)} />
          <Row label={`N = M − (K + L) — ${tr("материальная выгода", "material benefit")}`} value={fmt(N)} bold />
        </div>
        <div className="p-4 rounded-lg bg-muted/50 border space-y-2">
          <Row label={tr("Зарплата и другие доходы за год", "Salary and other annual income")} value={fmt(salary)} />
          <Row label={tr("НДФЛ с зарплаты (удерживает работодатель)", "PIT on salary (withheld by employer)")} value={fmt(salaryTax)} />
          <Row label={tr("Общий доход за год", "Total annual income")} value={fmt(total)} />
          <Row label={tr("Общий НДФЛ за год", "Total annual PIT")} value={fmt(salaryTax + tax)} bold />
          <Row label={tr("Из них к уплате с выгоды", "Of which on benefit")} value={fmt(tax)} bold />
        </div>
        <div className="p-4 rounded-lg bg-muted/50 border space-y-2">
          <Row label={tr("Что вы платите сейчас: цена исполнения + регистрация + налог", "What you pay now: exercise + registration + tax")} value={fmt(K + L + tax)} bold />
        </div>
      </div>
    );
  };

  const renderDividends = () => {
    if (!(dividends > 0)) return null;
    let tax = 0;
    let label = "";
    if (residency === "russia") {
      tax = divWithSalary ? marginalTax2027(salary, dividends) : progressiveTax2027(dividends);
      label = divWithSalary
        ? tr("НДФЛ, шкала 13–22% (дивиденды + зарплата)", "PIT, 13–22% scale (dividends + salary)")
        : tr("НДФЛ, шкала 13–22% (только дивиденды)", "PIT, 13–22% scale (dividends only)");
    } else if (residency === "kazakhstan") {
      const r = kzCert ? 0.1 : 0.15;
      tax = dividends * r;
      label = tr(`ИПН ${pct(r)}${kzCert ? " (с сертификатом)" : ""}, удерживает компания`, `IIT ${pct(r)}${kzCert ? " (with certificate)" : ""}, withheld by company`);
    } else {
      tax = dividends * NON_RESIDENT_DIVIDEND_RATE_2027;
      label = tr("Удерживаемый налог 30% (нерезидент РФ, по законопроекту)", "Withholding tax 30% (RF non-resident, per bill)");
    }
    return (
      <div className="space-y-4">
        <div className="p-6 rounded-xl gradient-primary text-primary-foreground shadow-lg">
          <p className="text-sm opacity-90 mb-1">{tr("Налог на дивиденды", "Dividend tax")}</p>
          <p className="text-4xl font-bold">{fmt(tax)}</p>
          <p className="text-xs opacity-60 mt-2">{label}</p>
        </div>
        <div className="p-4 rounded-lg bg-muted/50 border space-y-2">
          <Row label={tr("Дивиденды (до налога)", "Dividends (before tax)")} value={fmt(dividends)} />
          <Row label={tr("Налог", "Tax")} value={fmt(tax)} />
          <Row label={tr("Дивиденды после налога", "Dividends after tax")} value={fmt(dividends - tax)} bold />
        </div>
        {residency === "russia" && (
          <Alert><Info className="h-4 w-4" /><AlertDescription>{tr("Пока неясно, будут ли дивиденды учитываться отдельно от зарплаты или вместе с ней. По умолчанию шкала применяется только к сумме дивидендов за год. Ждём финальный текст закона и разъяснения Минфина.", "It is not yet clear whether dividends will be taxed separately from salary or together. By default the scale applies to annual dividends only. Awaiting the final law and Ministry of Finance guidance.")}</AlertDescription></Alert>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}><ArrowLeft className="w-5 h-5" /></Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">{tr("Рассчитать налог по операции в 2027 году", "Calculate tax in 2027")}</h1>
            <p className="text-sm text-muted-foreground">{tr("Налоги по опционам и дивидендам с 2027 года", "Option and dividend taxes from 2027")}</p>
          </div>
          <LanguageSwitcher />
        </div>

        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription className="space-y-2">
            <p>{tr("19 ноября Госдума приняла во втором чтении законопроект, меняющий НДФЛ для держателей опционов и акционеров. Закон ещё не принят, изменения должны вступить в силу с 1 января 2027 года.", "On 19 November the State Duma passed in second reading a bill changing PIT for option holders and shareholders. Not yet final; expected to take effect on 1 January 2027.")}</p>
            <div className="grid grid-cols-5 gap-1 text-xs text-center pt-1">
              {BRACKETS_2027.map((b, i) => {
                const from = i === 0 ? 0 : BRACKETS_2027[i - 1].upTo;
                const m = (v: number) => `${v / 1_000_000}`;
                return (
                  <div key={i} className="rounded-md bg-muted p-2">
                    <p className="font-semibold text-foreground">{pct(b.rate)}</p>
                    <p>{b.upTo === Infinity ? `> ${m(from)}` : `${m(from)}–${m(b.upTo)}`} {tr("млн ₽", "M ₽")}</p>
                  </div>
                );
              })}
            </div>
          </AlertDescription>
        </Alert>

        <Card className="shadow-card">
          <CardHeader><CardTitle className="text-lg">{tr("Тип операции", "Operation type")}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Tabs value={operation} onValueChange={v => setOperation(v as Operation)}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="conversion">{tr("Конвертация опционов", "Option conversion")}</TabsTrigger>
                <TabsTrigger value="dividends">{tr("Дивиденды", "Dividends")}</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="space-y-2">
              <Label>{tr("Налоговое резидентство", "Tax residency")}</Label>
              <Select value={residency} onValueChange={v => setResidency(v as Residency)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="russia">{tr("Россия", "Russia")}</SelectItem>
                  <SelectItem value="kazakhstan">{tr("Казахстан", "Kazakhstan")}</SelectItem>
                  <SelectItem value="other">{tr("Другая страна", "Other country")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {showSalary && (operation === "conversion" || divWithSalary) && (
              <div className="space-y-2">
                <Label htmlFor="salary">{tr("Зарплата и другие доходы за год (₽, до налога)", "Annual salary and other income (₽, before tax)")}</Label>
                <Input id="salary" type="number" placeholder="0" value={salary || ""} onChange={num(setSalary)} />
              </div>
            )}

            {operation === "conversion" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>{tr("Цена исполнения ($)", "Exercise price ($)")}</Label><Input type="number" step="0.01" value={strike || ""} onChange={num(setStrike)} /></div>
                  <div className="space-y-2"><Label>{tr("Количество опционов", "Number of options")}</Label><Input type="number" placeholder="0" value={count || ""} onChange={num(setCount)} /></div>
                </div>
                <div className="space-y-2"><Label>{tr("Расчетная стоимость акции ($)", "Estimated share value ($)")}</Label><Input type="number" step="0.01" placeholder="0" value={fair || ""} onChange={num(setFair)} /></div>
                <div className="space-y-2">
                  <Label>{tr("Курс USD/RUB", "USD/RUB rate")}</Label>
                  <div className="flex gap-2">
                    <Input type="number" step="0.01" value={rate || ""} onChange={num(setRate)} />
                    <Button variant="secondary" onClick={fetchRate} disabled={loadingRate}><RefreshCw className={`w-4 h-4 mr-1 ${loadingRate ? "animate-spin" : ""}`} />{tr("Курс ЦБ", "CBR rate")}</Button>
                  </div>
                </div>
                {renderConversion()}
              </>
            ) : (
              <>
                <div className="space-y-2"><Label>{tr("Сумма дивидендов за год (₽, до налога)", "Annual dividends (₽, before tax)")}</Label><Input type="number" placeholder="0" value={dividends || ""} onChange={num(setDividends)} /></div>
                {residency === "russia" && (
                  <label className="flex items-center gap-2 text-sm"><Checkbox checked={divWithSalary} onCheckedChange={v => setDivWithSalary(!!v)} />{tr("Учитывать дивиденды вместе с зарплатой (консервативный вариант)", "Combine dividends with salary (conservative)")}</label>
                )}
                {residency === "kazakhstan" && (
                  <label className="flex items-center gap-2 text-sm"><Checkbox checked={kzCert} onCheckedChange={v => setKzCert(!!v)} />{tr("Есть сертификат налогового резидентства", "I have a tax residency certificate")}</label>
                )}
                {renderDividends()}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
