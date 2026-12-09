# Kolumner i Items (Classic)

Items-listan i Classic (`/views/items/items.xhtml`) visar valfria kolumner. Kugghjulet till höger ovanför tabellen
öppnar *Column configuration* med två listor, Hidden och Visible. Flytta med dra och släpp eller knapparna Show,
Show all, Hide, Hide all, Move up och Move down. **Save** sparar valet i användarens inställningar (inte kundens
data), **Restore default** återställer. Stäng med krysset för att avbryta.

Att välja kolumner och sedan exportera (Export laddar ner en fil, kräver ok) är ofta enklare än att läsa artikel för
artikel. **Trend finns inte som kolumn**, och inte heller prognosen per månad. De läses i Worksheet eller via
[API:t](api.md).

143 kolumner i NES 26.20.0, grupperade som i dialogen. Standardvalet är markerat med *.

**Item details (32):** Item code\*, Warehouse name\*, Description\*, Master item code, Warehouse group name, Alt. group,
Buyer code, Item group 1, Item group 2, Unit cost (original currency), Unit cost, Act. date, Bin. loc., Notes, Unit of
measurement, Free text 1–10, Ordering cost, Sales price, Profit per unit, Margin, Markup, Order review cal., Receiv. cal.

**Item status (5):** Virtual\*, Virtually planned, Active, Deleted, Valid for calc.

**Supplier data (15):** Supplier\*, Eff. lead time\*, Master supplier, Dyn. lead time, Est. lead time, Stat. lead time,
Lead time, Ord. val. price, Min. ord. qty., Max. ord. qty., Mult. ord. qty., Bulk ord. qty. 1, Bulk ord. qty. 2,
Hazardous, Valid for return shipment

**Ordering (6):** Stock multiple, Stock multiple (sys.), Man. blocked, Has order, Wait to order, Repl. par. set

**Replenishment details (24):** Stocked\*, Exp. srv. lvl.\*, Demand distribution\*, Order level\*, Buffer stk.\*, Stocked
reason, Optimal stocked, Orders per year, Target srv. lvl., Exp. IFR, Exp. IFR (as if stocked), Exp. IFR (as if
non-stocked), Exp. NOOPY, Exp. BOQ, Exp. BO wait. time, Exp. NOOPY (as if stocked), Exp. NOOPY (as if non-stocked),
Optimal target srv. lvl., Opt. OQ, Constr. opt. OQ, Applied critical stock list, Repl. policy par. set, Compliant,
Stock coverage

**Forecast details (5):** EOD\*, Demand type, Std. dev., Fcst. par. set, Vol. dens.

**Seasonality (8):** Seasonally planned, App. seas. group, Dmd. pattern, Indiv. seas. reason, Noisiness, Amplitude,
Autocorrelation, Fitness

**Stock details (29):** Stock bal.\*, Stock bal. w. repl.\*, Tot. stk. due, Tot. stk. due w. repl., Target stk., Target
stk. val., Target stk. val. (as if stocked), Excess threshold, Return threshold, Return qualification threshold, Back
orders, Back orders w. repl., Current stock, Curr. stk. w. repl., Effective stk., Eff. stk. w. repl., Excess stk.,
Reserved stk., Res. stk. w. repl., Binning stock, Bin. stk. w. repl., Excl. from redistribution, Redist. qty., Redist.
threshold, Stk. in trans., Stk. in trans. w. repl., Excl. from virt. plan., Last dmd. date, Last dmd. date w. repl.

**Inventory policy (11):** Picks class\*, VAU class\*, Inventory policy, Total picks for class., Total picks (fcst.) for
class., VAU, VAU currency, Dem. vol. class, Dmd. vol., Freq. class, EOQ orders per year

**Replacement info (6):** Part of repl.\*, Replaced, Replacement info, Head of repl., Supplier repl. info., Replaced according to
supplier

**Return details (2):** Non-guaranteed returns enabled override, Guaranteed returns enabled override

Standardvalet kan skilja mellan användare, eftersom valet sparas per användare. Läs listorna med
[lista-kolumner.js](../scripts/lista-kolumner.js) när dialogen är öppen.
