/** Label and value pairs. Pairs without a value show "Not given". */
const Facts = ({ items }) => (
    <dl className="facts">
        {items.map(([label, value]) => (
            <div key={label}>
                <dt>{label}</dt>
                <dd>{value === undefined || value === null || value === '' ? <span className="muted">Not given</span> : value}</dd>
            </div>
        ))}
    </dl>
);

export default Facts;
