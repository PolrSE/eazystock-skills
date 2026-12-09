# Prognosparametrar i Forecasting configuration

Fälten i en prognosuppsättning, ordnade efter flik som i ES (NES 26.20.0). Rekommendationerna kommer från guidesidorna
för vyn. Huvudsidan är `screens/forecasting_configuration`, och varje flik har en egen undersida. Läs dem med
`las-guide.js` i eazystock-webb. Värdena är återgivna med egna ord. "–" betyder att vi inte har noterat någon
rekommendation.

Rekommendationerna är en startpunkt, inte facit. Jämför alltid med kundens nuvarande värden och testa ändringar i en
testuppsättning (se SKILL.md).

## General info (överst)

| Fält | Rekommenderat | Kommentar |
| --- | --- | --- |
| Owner | – | Vem som äger uppsättningen |
| Max. periods included in calculation | 24 | Hur många perioder bakåt prognosen använder |

## Demand analysis › Demand Outliers

Kunder som skapats sedan 25.10 får standarduppsättningar där outliers på transaktionsnivå (*TD outliers*) och *EPSD*
är avstängda. Release notes förklarar inte förkortningen EPSD. Kontrollera inställningarna hos nya kunder.

Undersidor: `screens/forecasting_configuration_transactional_demand_outliers`,
`screens/forecasting_configuration_period_outliers` och `screens/forecasting_configuration_step_change`.

| Sektion | Fält | Rekommenderat | Kommentar |
| --- | --- | --- | --- |
| Transactional Demand Outliers | Enable outlier evaluation | – | Off, Apply overrides, Calculate, Calculate and apply eller Calculate and apply only overrides. Bara "apply" påverkar prognosen |
| | IQR factor, Enable IQR threshold, Quartile threshold factor, Quartile algorithm | – | Hur långt från kvartilerna en transaktion får ligga |
| | Minimum positive demands | 5 | Färre positiva transaktioner än så ger ingen outlieranalys |
| | Days included | 365 | Hur långt bakåt transaktionerna analyseras |
| Period demand outliers | motsvarande fält per period | – | Samma idé på periodnivå |
| Step change | Enable, Periods for step detection, Number of outliers | – | Många outliers åt samma håll i följd tolkas som en bestående nivåförändring, efterfrågetypen Step change |

## Demand analysis › Demand type classification

Undersida: `screens/forecasting_configuration_demand_type`.

| Fält | Rekommenderat | Kommentar |
| --- | --- | --- |
| New threshold | 6 | Så länge artikeln har kortare historik än så räknas den som ny |
| Non-moving threshold | 12 | Gräns för när en artikel som slutat säljas blir Non-moving |
| Obsolete threshold | 24 | Gräns för när artikeln blir Obsolete |
| Intermittency threshold | 54 % | Skiljer intermittenta (Slow, Lumpy) från normala (Fast, Erratic) |
| Variability threshold | 2 | Dispersionskoefficient. Skiljer hög variation (Erratic, Lumpy) från låg (Fast, Slow) |
| Insufficient history threshold | 3 | Färre giltiga perioder ger typen Insufficient history |

## Forecasting › Statistical forecast › General info

Undersida: `screens/forecasting_configuration_general`.

| Fält | Rekommenderat | Kommentar |
| --- | --- | --- |
| Minimum periods for forecasting | 3 | |
| Periods to be forecasted | 13 | |
| Periods included in initialization | 21 | När *Max. periods included in calculation* är 24 och perioden är månad |
| Adjust non-positive picks | No | |

## Forecasting › Statistical forecast › Parameters and limits

Undersida: `screens/forecasting_configuration_parameters_and_limits`.

| Sektion | Fält | Rekommenderat | Typiskt | Kommentar |
| --- | --- | --- | --- | --- |
| Normal | EOD smoothing factor | 0,2 | Reservdelar 0,10–0,15, detaljhandel 0,20–0,25 | Hur snabbt nivån följer ny efterfrågan. Bara Fast och Erratic |
| Normal | Trend smoothing factor | 0,05 | 0,01–0,20 | Hur snabbt trenden följer. Bara Fast och Erratic. Lågt värde plus längre initiering motverkar att prognosen sjunker mot noll |
| Lumpy/slow | Enable Boylan-Syntetos | – | – | Annars glidande medelvärde. Med Boylan-Syntetos sjunker prognosen inte av en följd nollperioder |
| Lumpy/slow | Periods included to calculate size | 13 | 8–13 | Boylan-Syntetos: perioder med efterfrågan som storleken räknas på |
| Lumpy/slow | Periods included to calculate interval | 13 | 8–13 | Boylan-Syntetos: perioder som intervallet räknas på |
| Lumpy/slow | Max. periods included in moving average | 24 | – | |
| Alert limits | Large positive trend alert limit factor | 30 % | 20–40 % | Se eazystock-larm |
| Alert limits | Large negative trend alert limit factor | 30 % | 20–40 % | |
| Alert limits | Demand to date alert threshold | – | 80–100 % | Se eazystock-larm |
| Trend suppressors | Automatic trend suppression factor | 0,95 | 0,8–0,9 | Används bara när manuell dämpning är av |
| Trend suppressors | Enable manual trend suppression | – | – | Yes: bara de manuella faktorerna gäller |
| Manual trend suppressors | 1st–13th period | – | – | En faktor per framtida period. Knappen *Trend suppression graph* visar kurvan |
| Standard deviation limit factors | tabell | – | – | Golv och tak för standardavvikelsen. Ger larmen Minimum/Maximum constrained standard deviation |

## Forecasting › Effective forecast eller Final forecast

Undersidor: `screens/forecasting_configuration_effective_forecast_parameters` och
`screens/forecasting_configuration_final_forecast_parameters`. Vilken av flikarna som visas beror på installationen.

| Fält | Rekommenderat | Kommentar |
| --- | --- | --- |
| Vikter för statistisk, kausal och aggregerad prognos | – | 0–1000. Med vikten 0 för kausal och aggregerad blir prognosen rent statistisk |
| Periods for accuracy | 12 | Perioder som prognosprecisionen mäts över |

## Seasonality

Fliken visas bara om säsong är aktiverat. Fältnamnen här är förkortade och inte avstämda mot ES. Läs de exakta namnen
med `las-falt.js`. Undersidor: `screens/forecasting_configuration_general_seasonality`,
`screens/forecasting_configuration_individual_profile` och `screens/forecasting_configuration_automatic_application`.

| Sektion | Fält | Rekommenderat | Kommentar |
| --- | --- | --- | --- |
| General | Säsong för Lumpy och Slow | – | Om intermittenta artiklar får säsongsprofil |
| General | Inherit from replaced | – | Ersättande artikel ärver profilen |
| Individual profile | Decomposition | – | Classical eller Smoothed. Fönstret för Smoothed är högst 12 veckor |
| Individual profile | Profile lifetime | – | Antal dagar innan profilen räknas om |
| Individual profile | Minimum demand history | 12 månader eller mer | |
| Individual profile | Picks threshold | – | Gräns för antal plock |
| Individual profile | Deseasonalized scaling | 2 år | |
| Automatic application | Autocorrelation | 58 % (månad), 27 % (vecka) | Hur tydligt mönstret upprepas år för år |
| Automatic application | Amplitude | 30 % | Hur stora säsongssvängningarna måste vara |
| Automatic application | Noisiness | högst 0,5 | |
| Automatic application | Fitness | 0,1–0,25 | |

Måtten förklaras på guidesidan `concepts/seasonality_measures`. En profil som används men bryter mot gränserna ger
larmet *Applied individual seasonal profile not compliant*.
