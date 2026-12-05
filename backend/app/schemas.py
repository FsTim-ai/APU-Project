"""Canonical task output schemas (Pydantic v2) — see design.md §4.2."""
from typing import Literal
from pydantic import BaseModel, Field


class CitationRef(BaseModel):
    chunk_id: str = Field(..., description="Exact ID from rag_chunks, e.g. 'LHDN-CLASS-004'")
    excerpt: str = Field(..., description="Short supporting quote or code definition")


class OrderLineItem(BaseModel):
    item_name: str
    sku_or_variant: str | None = None
    quantity: int = Field(..., ge=1)
    modification_note: str | None = None


class CustomerReplyAndOrderOutput(BaseModel):
    detected_customer_languages: list[Literal["BM", "EN", "ZH", "MANGLISH"]]
    intent: Literal["ORDER_PLACEMENT", "ORDER_MODIFICATION", "SHIPPING_CROSS_BORDER", "REFUND_ISSUE", "GENERAL_FAQ"]
    suggested_reply: str
    destination_country: Literal["MY", "SG", "OTHER"] = "MY"
    extracted_items: list[OrderLineItem] = []
    requires_human_escalation: bool = False
    citations: list[CitationRef] = []


class InvoiceLineItem(BaseModel):
    description: str
    quantity: float = Field(..., gt=0)
    unit_price_minor: int
    line_total_minor: int
    suggested_lhdn_classification_code: str = Field(..., pattern=r"^\d{3}$")
    tax_type: Literal["SST_6", "SST_8", "SST_10", "EXEMPT", "OUT_OF_SCOPE_CROSS_BORDER"]


class MyInvoisExtractionOutput(BaseModel):
    supplier_name: str
    supplier_ssm_or_reg: str | None = None
    supplier_tin: str | None = None
    invoice_number: str | None = None
    invoice_date_iso: str | None = None
    original_currency: Literal["MYR", "SGD", "CNY", "USD"]
    cross_border_conversion_required: bool
    subtotal_minor: int
    tax_total_minor: int
    grand_total_minor: int
    arithmetic_warning: bool
    needs_human_review: bool = False
    line_items: list[InvoiceLineItem]
    citations: list[CitationRef] = []


SCHEMA_REGISTRY = {
    "CustomerReplyAndOrderOutput.v1": CustomerReplyAndOrderOutput,
    "MyInvoisExtractionOutput.v1": MyInvoisExtractionOutput,
}
