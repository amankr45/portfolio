import React, { cloneElement, isValidElement, useId } from 'react';

export default function CmsField({
  label,
  id,
  labelId,
  className = '',
  children,
}) {
  const generatedId = useId();
  const childId = isValidElement(children) ? children.props?.id : undefined;
  const controlId = id || childId || generatedId;
  const resolvedLabelId = labelId || `${controlId}-label`;
  const wrapperClass = className ? `${className} cms-field` : 'cms-field';

  const renderControl = () => {
    if (typeof children === 'function') {
      return children({ id: controlId, labelId: resolvedLabelId });
    }
    if (isValidElement(children) && !children.props?.id) {
      return cloneElement(children, { id: controlId });
    }
    return children;
  };

  return (
    <div className={wrapperClass}>
      <label className="cms-label" htmlFor={controlId} id={resolvedLabelId}>
        {label}
      </label>
      {renderControl()}
    </div>
  );
}
